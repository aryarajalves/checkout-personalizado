import time
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.core.database import Base, get_db
from app.core.cache import InMemoryTTLCache, product_cache, invalidate_product_cache
from app.models.product import Product
from app.models.order import Order
from app.models.webhook import ProductWebhook, WebhookDispatchLog
from app.services.webhook_dispatcher_service import dispatch_order_webhooks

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
    product_cache.clear()
    yield
    Base.metadata.drop_all(bind=engine)
    app.dependency_overrides.pop(get_db, None)
    product_cache.clear()

@pytest.fixture
def db():
    database = TestingSessionLocal()
    try:
        yield database
    finally:
        database.close()

def test_in_memory_ttl_cache_operations():
    cache = InMemoryTTLCache(default_ttl=2)
    
    # 1. Armazenamento e recuperação imediata
    cache.set("curso:python", {"nome": "Python Pro", "preco": 197.0})
    val = cache.get("curso:python")
    assert val is not None
    assert val["nome"] == "Python Pro"

    # 2. Invalidação de chave específica
    cache.delete("curso:python")
    assert cache.get("curso:python") is None

    # 3. Invalidação por prefixo
    cache.set("public_slug:curso-a", "dados a")
    cache.set("public_slug:curso-b", "dados b")
    cache.set("outra_chave:x", "permanece")
    
    cache.invalidate_prefix("public_slug:")
    assert cache.get("public_slug:curso-a") is None
    assert cache.get("public_slug:curso-b") is None
    assert cache.get("outra_chave:x") == "permanece"

    # 4. Expiração natural por TTL
    cache.set("expira_rapido", "tempo curto", ttl_seconds=1)
    assert cache.get("expira_rapido") == "tempo curto"
    time.sleep(1.1)
    assert cache.get("expira_rapido") is None

def test_public_checkout_product_caching(db):
    # Cria produto
    prod = Product(
        name="Mentoria High Ticket",
        slug="mentoria-high-ticket",
        price_brl=4997.0,
        is_active=True
    )
    db.add(prod)
    db.commit()

    # 1ª Requisição (alimenta o cache)
    res1 = client.get("/api/v1/products/public/mentoria-high-ticket")
    assert res1.status_code == 200
    assert res1.json()["name"] == "Mentoria High Ticket"

    # Verifica se chave foi registrada no cache
    cached_val = product_cache.get("public_slug:mentoria-high-ticket")
    assert cached_val is not None
    assert cached_val.slug == "mentoria-high-ticket"

    # 2ª Requisição (retorna direto do cache em microssegundos)
    res2 = client.get("/api/v1/products/public/mentoria-high-ticket")
    assert res2.status_code == 200
    assert res2.json()["slug"] == "mentoria-high-ticket"

    # Invalidação explícita
    invalidate_product_cache(slug="mentoria-high-ticket")
    assert product_cache.get("public_slug:mentoria-high-ticket") is None

def test_parallel_webhook_dispatching(db):
    prod = Product(name="Produto Webhooks", slug="prod-wh", price_brl=100.0, is_active=True)
    db.add(prod)
    db.commit()

    order = Order(
        order_code="ORD-WH-PARALLEL",
        product_id=prod.id,
        customer_name="Comprador Concorrente",
        customer_email="wh@teste.com",
        customer_phone="11999998888",
        amount_brl=100.0,
        payment_method="pix",
        status="paid"
    )
    db.add(order)

    # Cria 3 webhooks para o produto com URLs simuladas
    wh1 = ProductWebhook(product_id=prod.id, name="WH 1", url="http://127.0.0.1:9999/wh1", events='["*"]', is_active=True)
    wh2 = ProductWebhook(product_id=prod.id, name="WH 2", url="http://127.0.0.1:9999/wh2", events='["order.approved"]', is_active=True)
    wh3 = ProductWebhook(product_id=prod.id, name="WH 3", url="http://127.0.0.1:9999/wh3", events='["order.approved"]', is_active=True)
    db.add_all([wh1, wh2, wh3])
    db.commit()

    # O despacho deve executar em paralelo sem travar
    logs = dispatch_order_webhooks(order, "order.approved", db)
    assert len(logs) == 3
    for log in logs:
        assert log.order_id == order.id
        assert log.event == "order.approved"
