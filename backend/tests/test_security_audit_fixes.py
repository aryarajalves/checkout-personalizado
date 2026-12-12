import pytest
import hmac
import hashlib
import json
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.core.database import Base, get_db
from app.core.rate_limit import limiter
from app.core.encryption import encrypt_value, decrypt_value, is_encrypted
from app.models.user import User
from app.models.product import Product
from app.models.order import Order
from app.models.gateway import GatewaySetting
from app.models.fiscal import FiscalSetting
from app.core.security import get_password_hash

SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"
engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

client = TestClient(app)

@pytest.fixture(autouse=True)
def setup_db():
    app.dependency_overrides[get_db] = override_get_db
    Base.metadata.create_all(bind=engine)
    limiter.clear_all()
    yield
    Base.metadata.drop_all(bind=engine)
    app.dependency_overrides.pop(get_db, None)
    limiter.clear_all()

@pytest.fixture
def db():
    database = TestingSessionLocal()
    try:
        yield database
    finally:
        database.close()

def test_login_rate_limiting(db):
    # Cria usuário de teste
    user = User(
        email="vitima@empresa.com",
        name="Vitima",
        hashed_password=get_password_hash("SenhaCerta123!"),
        role="admin",
        is_active=True
    )
    db.add(user)
    db.commit()

    # 5 tentativas com senha errada
    for i in range(5):
        res = client.post(
            "/api/v1/auth/login",
            json={"email": "vitima@empresa.com", "password": f"SenhaErrada{i}"}
        )
        assert res.status_code == 401

    # 6ª tentativa deve ser bloqueada por rate limit (429 Too Many Requests)
    res_blocked = client.post(
        "/api/v1/auth/login",
        json={"email": "vitima@empresa.com", "password": "SenhaErrada6"}
    )
    assert res_blocked.status_code == 429
    assert "Muitas tentativas" in res_blocked.json()["detail"]
    assert "Retry-After" in res_blocked.headers

def test_pagarme_webhook_security_signature_validation(db):
    prod = Product(name="Produto Pagarme", slug="prod-pagarme", price_brl=150.0, is_active=True)
    db.add(prod)
    db.commit()

    # Cria pedido
    order = Order(
        order_code="ORD-PAGARME-SEC-1",
        product_id=prod.id,
        customer_name="Comprador Seguro",
        customer_email="seguro@pagarme.com",
        customer_phone="11999998888",
        amount_brl=150.0,
        payment_method="pix",
        status="pending"
    )
    db.add(order)

    # Configura gateway Pagar.me com secret
    secret = "secret_webhook_pagarme_token_xyz999"
    gateway = GatewaySetting(
        gateway_name="pagarme",
        is_active=True,
        environment="sandbox",
        webhook_secret=encrypt_value(secret)
    )
    db.add(gateway)
    db.commit()

    payload = {
        "type": "order.paid",
        "data": {
            "code": "ORD-PAGARME-SEC-1",
            "id": "ch_pagarme_test_123"
        }
    }
    raw_payload_bytes = json.dumps(payload).encode("utf-8")

    # 1. Tentativa sem token secreto -> 401 Unauthorized
    res_unauth = client.post(
        "/api/v1/webhooks/pagarme",
        content=raw_payload_bytes,
        headers={"Content-Type": "application/json"}
    )
    assert res_unauth.status_code == 401
    assert "Assinatura ou token" in res_unauth.json()["detail"]

    # 2. Tentativa com token secreto correto no header -> 200 OK
    res_token = client.post(
        "/api/v1/webhooks/pagarme",
        content=raw_payload_bytes,
        headers={
            "Content-Type": "application/json",
            "X-Webhook-Token": secret
        }
    )
    assert res_token.status_code == 200
    assert res_token.json()["status"] == "processed"

    # Verifica se status atualizou para paid
    db.refresh(order)
    assert order.status == "paid"

def test_pagarme_webhook_hmac_signature_validation(db):
    prod = Product(name="Produto HMAC", slug="prod-hmac", price_brl=200.0, is_active=True)
    db.add(prod)
    db.commit()

    order = Order(
        order_code="ORD-PAGARME-HMAC-2",
        product_id=prod.id,
        customer_name="Comprador HMAC",
        customer_email="hmac@pagarme.com",
        customer_phone="11999998888",
        amount_brl=200.0,
        payment_method="credit_card",
        status="pending"
    )
    db.add(order)

    secret = "hmac_secret_key_pagarme_2026"
    gateway = GatewaySetting(
        gateway_name="pagarme",
        is_active=True,
        environment="sandbox",
        webhook_secret=encrypt_value(secret)
    )
    db.add(gateway)
    db.commit()

    payload = {
        "type": "order.paid",
        "data": {
            "code": "ORD-PAGARME-HMAC-2",
            "id": "ch_hmac_999"
        }
    }
    raw_bytes = json.dumps(payload).encode("utf-8")
    hmac_signature = hmac.new(secret.encode("utf-8"), raw_bytes, hashlib.sha256).hexdigest()

    # Envia com assinatura HMAC válida no X-Hub-Signature
    res = client.post(
        "/api/v1/webhooks/pagarme",
        content=raw_bytes,
        headers={
            "Content-Type": "application/json",
            "X-Hub-Signature": f"sha256={hmac_signature}"
        }
    )
    assert res.status_code == 200
    db.refresh(order)
    assert order.status == "paid"

def test_asaas_webhook_security_token_validation(db):
    secret = "asaas_secret_webhook_token_555"
    gateway = GatewaySetting(
        gateway_name="asaas",
        is_active=True,
        environment="sandbox",
        webhook_secret=encrypt_value(secret)
    )
    db.add(gateway)
    db.commit()

    payload = {"event": "PAYMENT_RECEIVED", "payment": {"id": "pay_asaas_inexistente"}}

    # Sem token -> 401
    res_no_token = client.post("/api/v1/webhooks/asaas", json=payload)
    assert res_no_token.status_code == 401

    # Token incorreto -> 401
    res_wrong = client.post(
        "/api/v1/webhooks/asaas",
        json=payload,
        headers={"asaas-access-token": "token_errado"}
    )
    assert res_wrong.status_code == 401

    # Token correto -> passa da autenticação (retorna ignored pois parcela não existe no db)
    res_ok = client.post(
        "/api/v1/webhooks/asaas",
        json=payload,
        headers={"asaas-access-token": secret}
    )
    assert res_ok.status_code == 200

def test_gateway_credentials_encryption_at_rest(db):
    raw_api_key = "sk_live_pagarme_super_secreta_999888777"
    raw_secret = "whsec_pagarme_segredo_123"

    from app.services.gateway_service import save_gateway_setting
    from app.schemas.gateway import GatewaySettingUpdate

    update_payload = GatewaySettingUpdate(
        gateway_name="pagarme",
        is_active=True,
        environment="production",
        api_key=raw_api_key,
        webhook_secret=raw_secret
    )
    response = save_gateway_setting(db, update_payload)

    # 1. Na resposta para a UI/API, os segredos devem estar mascarados
    assert response.api_key_masked == "sk_l****8777"
    assert response.webhook_secret_masked == "whse****_123"

    # 2. No banco de dados, o campo DEVE estar cifrado com 'enc::'
    db_record = db.query(GatewaySetting).filter(GatewaySetting.gateway_name == "pagarme").first()
    assert is_encrypted(db_record.api_key) is True
    assert db_record.api_key != raw_api_key
    assert is_encrypted(db_record.webhook_secret) is True
    assert db_record.webhook_secret != raw_secret

    # 3. Decifragem restaura o valor original
    assert decrypt_value(db_record.api_key) == raw_api_key
    assert decrypt_value(db_record.webhook_secret) == raw_secret
