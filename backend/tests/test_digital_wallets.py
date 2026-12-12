"""
Testes unitários para pagamentos via Carteiras Digitais Mobile (Apple Pay & Google Pay) (#19).
"""
import pytest
from datetime import datetime, timezone
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.core.database import Base, get_db
from app.models.product import Product, ProductSplitRule, ProductOrderBump
from app.models.gateway import SplitRecipient
from app.models.order import Order, OrderPayment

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
def setup_database():
    app.dependency_overrides[get_db] = override_get_db
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)

@pytest.fixture
def product_with_wallets():
    db = TestingSessionLocal()
    prod = Product(
        name="Curso Mobile Pro",
        slug="curso-mobile-pro",
        price_brl=150.0,
        price_usd=30.0,
        is_active=True,
        enable_digital_wallets=True,
    )
    db.add(prod)
    db.commit()
    db.refresh(prod)
    prod_id = prod.id
    db.close()
    return prod

@pytest.fixture
def product_wallets_disabled():
    db = TestingSessionLocal()
    prod = Product(
        name="Mentoria Privada",
        slug="mentoria-privada-sem-wallet",
        price_brl=1000.0,
        is_active=True,
        enable_digital_wallets=False,
    )
    db.add(prod)
    db.commit()
    db.refresh(prod)
    db.close()
    return prod

def test_apple_pay_checkout_success(product_with_wallets):
    payload = {
        "slug": product_with_wallets.slug,
        "name": "Maria Silva",
        "email": "maria.silva@apple.com",
        "phone": "11988887777",
        "payment_method": "digital_wallet",
        "wallet_type": "apple_pay",
        "wallet_token": "token_apple_pay_mock_123456",
    }

    res = client.post("/api/v1/checkout/process", json=payload)
    assert res.status_code == 201
    data = res.json()

    assert data["status"] == "paid"
    assert data["payment_method"] == "digital_wallet"
    assert data["wallet_type"] == "apple_pay"
    assert data["amount_brl"] == 150.0
    assert len(data["payments"]) == 1
    assert data["payments"][0]["card_brand"] == "Apple Pay"
    assert data["payments"][0]["wallet_type"] == "apple_pay"

    # Verifica no banco de dados
    db = TestingSessionLocal()
    order_db = db.query(Order).filter(Order.order_code == data["order_code"]).first()
    assert order_db is not None
    assert order_db.status == "paid"
    assert order_db.wallet_type == "apple_pay"
    assert order_db.external_transaction_id.startswith("wal_app_")
    db.close()

def test_google_pay_checkout_success(product_with_wallets):
    payload = {
        "slug": product_with_wallets.slug,
        "name": "João Souza",
        "email": "joao.souza@gmail.com",
        "phone": "11977776666",
        "payment_method": "google_pay",
        "wallet_type": "google_pay",
        "wallet_token": "token_google_pay_mock_654321",
    }

    res = client.post("/api/v1/checkout/process", json=payload)
    assert res.status_code == 201
    data = res.json()

    assert data["status"] == "paid"
    assert data["payment_method"] == "digital_wallet"
    assert data["wallet_type"] == "google_pay"
    assert data["amount_brl"] == 150.0
    assert data["payments"][0]["card_brand"] == "Google Pay"

def test_digital_wallets_blocked_when_disabled(product_wallets_disabled):
    payload = {
        "slug": product_wallets_disabled.slug,
        "name": "Carlos Lima",
        "email": "carlos.lima@test.com",
        "phone": "11966665555",
        "payment_method": "digital_wallet",
        "wallet_type": "apple_pay",
    }

    res = client.post("/api/v1/checkout/process", json=payload)
    assert res.status_code == 400
    assert "Carteiras digitais" in res.json()["detail"]

def test_digital_wallets_with_order_bumps_and_split(product_with_wallets):
    db = TestingSessionLocal()
    # Adiciona sócio de split
    recipient = SplitRecipient(
        name="Co-produtor Tech",
        email="tech@parceiro.com",
        document="12345678901",
        default_percentage=30.0,
        is_active=True
    )
    db.add(recipient)
    db.commit()
    db.refresh(recipient)

    split_rule = ProductSplitRule(
        product_id=product_with_wallets.id,
        recipient_id=recipient.id,
        percentage=30.0
    )
    db.add(split_rule)

    # Adiciona order bump
    bump = ProductOrderBump(
        product_id=product_with_wallets.id,
        title="Áudiobook Extra",
        price_brl=50.0,
        is_active=True
    )
    db.add(bump)
    db.commit()
    db.refresh(bump)
    bump_id = bump.id
    db.close()

    payload = {
        "slug": product_with_wallets.slug,
        "name": "Ana Ribeiro",
        "email": "ana.ribeiro@apple.com",
        "phone": "11955554444",
        "payment_method": "digital_wallet",
        "wallet_type": "apple_pay",
        "bump_ids": [bump_id],
    }

    res = client.post("/api/v1/checkout/process", json=payload)
    assert res.status_code == 201
    data = res.json()

    # Preço base (150) + bump (50) = 200
    assert data["amount_brl"] == 200.0
    assert len(data["splits"]) == 1
    # 30% de 200 = 60
    assert data["splits"][0]["amount_brl"] == 60.0
