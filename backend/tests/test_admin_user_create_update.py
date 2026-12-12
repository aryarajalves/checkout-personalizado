import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.core.database import Base, get_db
from app.core.security import get_password_hash
from app.models.user import User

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
def setup_db():
    app.dependency_overrides[get_db] = override_get_db
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    superadmin = User(
        name="Super Admin",
        email="super@aurapay.com",
        hashed_password=get_password_hash("SuperAdmin@2026!"),
        role="superadmin",
        is_active=True,
    )
    db.add(superadmin)
    db.commit()
    db.close()
    yield
    Base.metadata.drop_all(bind=engine)
    app.dependency_overrides.clear()


client = TestClient(app)


def _get_superadmin_headers():
    res = client.post("/api/v1/auth/login", json={
        "email": "super@aurapay.com",
        "password": "SuperAdmin@2026!",
    })
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_create_user_direct_success_and_weak_password_rejected():
    headers = _get_superadmin_headers()

    # Senha fraca (menos de 12 caracteres)
    weak_res = client.post("/api/v1/auth/users", json={
        "name": "Carlos Silva",
        "email": "carlos@teste.com",
        "password": "Ab1!",
    }, headers=headers)
    assert weak_res.status_code == 422

    # Criação válida sem WhatsApp (opcional)
    ok_res = client.post("/api/v1/auth/users", json={
        "name": "Carlos Silva",
        "email": "carlos@teste.com",
        "password": "SenhaForte@2026",
    }, headers=headers)
    assert ok_res.status_code == 201
    data = ok_res.json()
    assert data["name"] == "Carlos Silva"
    assert data["email"] == "carlos@teste.com"
    assert data["role"] == "user"
    assert data["is_active"] is True
    assert data["phone"] is None

    # Usuário já consegue fazer login imediatamente
    login_res = client.post("/api/v1/auth/login", json={
        "email": "carlos@teste.com",
        "password": "SenhaForte@2026",
    })
    assert login_res.status_code == 200


def test_update_user_name_email_and_role():
    headers = _get_superadmin_headers()
    created = client.post("/api/v1/auth/users", json={
        "name": "Maria Souza",
        "email": "maria@teste.com",
        "phone": "(11) 98888-7777",
        "password": "SenhaForte@2026",
        "role": "user",
    }, headers=headers).json()

    patch_res = client.patch(f"/api/v1/auth/users/{created['id']}", json={
        "name": "Maria Editada",
        "email": "maria.nova@teste.com",
        "role": "admin",
    }, headers=headers)
    assert patch_res.status_code == 200
    updated = patch_res.json()
    assert updated["name"] == "Maria Editada"
    assert updated["email"] == "maria.nova@teste.com"
    assert updated["role"] == "admin"
