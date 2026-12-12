import pytest
from unittest.mock import patch
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.core.database import Base, get_db
from app.core.config import settings
from app.core.security import get_password_hash
from app.models.user import User
from app.models.product import Product
from app.models.order import Order
from app.models.webhook import ProductWebhook
from app.services import webhook_dispatcher_service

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

@pytest.fixture(autouse=True)
def setup_database():
    app.dependency_overrides[get_db] = override_get_db
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()

    superadmin = User(
        email=settings.SUPERADMIN_EMAIL,
        name=settings.SUPERADMIN_NAME,
        hashed_password=get_password_hash(settings.SUPERADMIN_PASSWORD),
        role="superadmin",
        is_active=True,
    )
    db.add(superadmin)

    product = Product(
        name="Curso Especial de Vendas",
        slug="curso-especial-vendas",
        price_brl=197.0,
        is_active=True,
    )
    db.add(product)
    db.commit()

    yield

    Base.metadata.drop_all(bind=engine)
    app.dependency_overrides.clear()

def get_auth_token(client: TestClient) -> str:
    res = client.post("/api/v1/auth/login", json={
        "email": settings.SUPERADMIN_EMAIL,
        "password": settings.SUPERADMIN_PASSWORD,
    })
    return res.json()["access_token"]

def test_create_webhook_with_bank_slip_generated_event():
    client = TestClient(app)
    token = get_auth_token(client)
    headers = {"Authorization": f"Bearer {token}"}

    # Criar webhook com o novo evento order.bank_slip_generated
    response = client.post(
        "/api/v1/products/1/webhooks",
        headers=headers,
        json={
            "name": "n8n - Boleto e Vendas",
            "url": "https://n8n.meusite.com/webhook/test",
            "events": ["order.approved", "order.bank_slip_generated"],
            "secret_key": "minha_chave_hmac",
            "is_active": True,
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "n8n - Boleto e Vendas"
    assert "order.bank_slip_generated" in data["events"]

def test_test_webhook_delivery_with_bank_slip_generated():
    client = TestClient(app)
    token = get_auth_token(client)
    headers = {"Authorization": f"Bearer {token}"}

    with patch("app.services.webhook_dispatcher_service.send_http_webhook") as mock_send:
        mock_send.return_value = (200, "OK", True, None)

        response = client.post(
            "/api/v1/products/1/webhooks/test-dispatch",
            headers=headers,
            json={
                "url": "https://n8n.meusite.com/webhook/test",
                "secret_key": "segredo123",
                "event": "order.bank_slip_generated",
            },
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True

        # Verificar se o payload enviado para o mock contém Boleto Gerado e campos de boleto
        call_args = mock_send.call_args
        payload_sent = call_args[0][1]
        assert payload_sent["event"] == "Boleto Gerado"
        assert payload_sent["event_raw"] == "order.bank_slip_generated"
        assert payload_sent["order"]["payment_method"] == "boleto"
        assert payload_sent["order"]["bank_slip_url"] is not None
        assert payload_sent["order"]["bank_slip_bar_code"] is not None

def test_dispatch_order_webhooks_bank_slip_event():
    db = TestingSessionLocal()
    try:
        wh = ProductWebhook(
            product_id=1,
            name="Webhook Boleto",
            url="https://mock.webhook.site/boleto",
            events='["order.bank_slip_generated"]',
            is_active=True,
        )
        db.add(wh)

        order = Order(
            order_code="ORD-BOLETO-001",
            product_id=1,
            customer_name="Comprador Boleto",
            customer_email="boleto@teste.com",
            customer_phone="11988887777",
            customer_phone_ddi="55",
            amount_brl=197.0,
            payment_method="asaas_installments",
            gateway_name="asaas",
            status="pending",
        )
        db.add(order)
        db.commit()
        db.refresh(order)

        with patch("app.services.webhook_dispatcher_service.send_http_webhook") as mock_send:
            mock_send.return_value = (200, "OK", True, None)
            logs = webhook_dispatcher_service.dispatch_order_webhooks(order, "order.bank_slip_generated", db)

            assert len(logs) == 1
            assert logs[0].event == "order.bank_slip_generated"
            assert logs[0].success is True
    finally:
        db.close()
