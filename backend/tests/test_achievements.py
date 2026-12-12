import pytest
from datetime import datetime, timezone
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.core.database import Base, get_db
from app.core.config import settings
from app.core.security import get_password_hash, create_access_token
from app.models.user import User
from app.models.achievement import Achievement, SystemSoundSetting
from app.models.product import Product
from app.models.order import Order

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
    db = TestingSessionLocal()

    # Cria Superadmin
    superadmin = User(
        email=settings.SUPERADMIN_EMAIL,
        name=settings.SUPERADMIN_NAME,
        hashed_password=get_password_hash(settings.SUPERADMIN_PASSWORD),
        role="superadmin",
        is_active=True
    )
    db.add(superadmin)

    # Cria conquistas padrão
    initial_achievements = [
        {"code": "revenue_1k", "title": "Primeiros Passos", "description": "1k faturamento", "category": "revenue", "tier": "bronze", "target_value": 1000.0, "icon": "bronze"},
        {"code": "revenue_10k", "title": "Cinco Dígitos", "description": "10k faturamento", "category": "revenue", "tier": "silver", "target_value": 10000.0, "icon": "silver"},
        {"code": "revenue_100k", "title": "Clube 6D", "description": "100k faturamento", "category": "revenue", "tier": "gold", "target_value": 100000.0, "icon": "gold"},
        {"code": "revenue_1m", "title": "Milionário", "description": "1M faturamento", "category": "revenue", "tier": "diamond", "target_value": 1000000.0, "icon": "diamond"},
        {"code": "revenue_10m", "title": "Titan", "description": "10M faturamento", "category": "revenue", "tier": "crown", "target_value": 10000000.0, "icon": "crown"},
        {"code": "first_pix", "title": "Primeiro Pix", "description": "1ª venda Pix", "category": "special", "tier": "special", "target_value": 1.0, "icon": "pix"},
        {"code": "bumps_50", "title": "Máquina Bumps", "description": "50 bumps", "category": "special", "tier": "special", "target_value": 50.0, "icon": "lightning"},
        {"code": "rescued_card_sale", "title": "Venda Resgatada", "description": "Fallback", "category": "special", "tier": "special", "target_value": 1.0, "icon": "shield"},
        {"code": "golden_day_10k", "title": "Dia Dourado", "description": "10k dia", "category": "special", "tier": "special", "target_value": 10000.0, "icon": "rocket"},
    ]
    for ach in initial_achievements:
        db.add(Achievement(**ach, unlocked=False))

    db.add(SystemSoundSetting(sales_sound_default="chaching", daily_sales_target=5000.0, enable_sound=True))
    db.commit()
    db.close()

    yield

    Base.metadata.drop_all(bind=engine)

def get_auth_token():
    db = TestingSessionLocal()
    user = db.query(User).filter(User.email == settings.SUPERADMIN_EMAIL).first()
    user_id = str(user.id)
    db.close()
    token = create_access_token(data={"sub": user_id, "role": "superadmin"})
    return {"Authorization": f"Bearer {token}"}

def test_get_achievements_summary():
    headers = get_auth_token()
    response = client.get("/api/v1/achievements", headers=headers)
    assert response.status_code == 200
    data = response.json()

    assert "total_gross_revenue" in data
    assert "next_tier_progress" in data
    assert "daily_metrics" in data
    assert "revenue_achievements" in data
    assert "special_achievements" in data
    assert "sound_settings" in data
    assert len(data["revenue_achievements"]) == 5
    assert len(data["special_achievements"]) == 4

def test_revenue_tier_progress_and_unlock():
    headers = get_auth_token()
    db = TestingSessionLocal()

    # Cria produto
    product = Product(
        name="Curso Escala AuraPay",
        slug="curso-escala-aurapay",
        price_brl=1200.0,
        is_active=True
    )
    db.add(product)
    db.commit()
    db.refresh(product)

    # Cria pedido pago de R$ 1.200 (desbloqueia R$ 1.000 / Bronze)
    order = Order(
        order_code="ORD-AURA-1200",
        product_id=product.id,
        customer_name="Comprador VIP",
        customer_email="vip@teste.com",
        customer_phone="11999999999",
        amount_brl=1200.0,
        payment_method="pix",
        status="paid",
        paid_at=datetime.now(timezone.utc)
    )
    db.add(order)
    db.commit()
    db.close()

    response = client.get("/api/v1/achievements", headers=headers)
    assert response.status_code == 200
    data = response.json()

    assert data["total_gross_revenue"] >= 1200.0

    # Verifica se a conquista de 1k foi desbloqueada
    ach_1k = next(a for a in data["revenue_achievements"] if a["code"] == "revenue_1k")
    assert ach_1k["unlocked"] is True
    assert ach_1k["progress_percent"] == 100.0

    # Verifica se o primeiro pix foi desbloqueado
    ach_pix = next(a for a in data["special_achievements"] if a["code"] == "first_pix")
    assert ach_pix["unlocked"] is True

    # Next tier deve ser silver (10k)
    progress = data["next_tier_progress"]
    assert progress["current_tier"] == "bronze"
    assert progress["next_tier"] == "silver"
    assert progress["remaining_revenue"] <= 8800.0

def test_sound_settings_crud():
    headers = get_auth_token()

    # Get settings
    get_res = client.get("/api/v1/achievements/settings", headers=headers)
    assert get_res.status_code == 200
    settings_data = get_res.json()
    assert "sales_sound_default" in settings_data
    assert "daily_sales_target" in settings_data

    # Update settings
    put_res = client.put(
        "/api/v1/achievements/settings",
        headers=headers,
        json={
            "sales_sound_default": "fanfare",
            "daily_sales_target": 15000.0,
            "enable_sound": True
        }
    )
    assert put_res.status_code == 200
    updated = put_res.json()
    assert updated["sales_sound_default"] == "fanfare"
    assert updated["daily_sales_target"] == 15000.0

def test_sale_sound_trigger_fallback_and_product_override():
    db = TestingSessionLocal()
    # Cria produto com som customizado
    prod = Product(
        name="Mentoria Black",
        slug="mentoria-black-som",
        price_brl=5000.0,
        is_active=True,
        sales_sound="bell"
    )
    db.add(prod)
    db.commit()
    db.refresh(prod)
    prod_id = prod.id
    db.close()

    # Consulta som do produto
    res = client.get(f"/api/v1/achievements/sale-sound?product_id={prod_id}")
    assert res.status_code == 200
    assert res.json()["sound_code"] == "bell"

    # Consulta sem produto (usa o padrão do sistema)
    res_default = client.get("/api/v1/achievements/sale-sound")
    assert res_default.status_code == 200
    assert "sound_code" in res_default.json()
