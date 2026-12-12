import pytest
from datetime import datetime, timezone, timedelta
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.api.v1.endpoints.users import get_current_user
from app.main import app
from app.models.user import User
from app.models.product import Product
from app.models.order import Order
from app.models.fiscal import FiscalSetting, OrderInvoice
from app.services.enotas_service import EnotasService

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

def override_get_current_user():
    return User(
        id=1,
        name="Admin Teste",
        email="admin@test.com",
        role="superadmin",
        is_active=True
    )

app.dependency_overrides[get_db] = override_get_db
app.dependency_overrides[get_current_user] = override_get_current_user

client = TestClient(app)

@pytest.fixture(autouse=True)
def setup_database():
    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_get_current_user
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    try:
        settings = FiscalSetting(
            provider="enotas",
            api_key="test_api_key_123456",
            company_id="company_test_id",
            enable_auto_emission=True,
            default_warranty_days=7,
            municipal_service_code="01.07",
            cnae_code="8599-6/04",
            service_description="Treinamento online",
            deduct_refunds=True,
            environment="sandbox"
        )
        db.add(settings)
        db.commit()
    finally:
        db.close()
    yield
    Base.metadata.drop_all(bind=engine)

def test_get_and_update_fiscal_settings():
    # 1. GET settings
    res = client.get("/api/v1/fiscal/settings")
    assert res.status_code == 200
    data = res.json()
    assert data["provider"] == "enotas"
    assert data["default_warranty_days"] == 7
    assert "test****3456" in data["api_key_masked"]

    # 2. PUT settings
    payload = {
        "default_warranty_days": 15,
        "environment": "production",
        "service_description": "Curso completo de Programação"
    }
    update_res = client.put("/api/v1/fiscal/settings", json=payload)
    assert update_res.status_code == 200
    updated_data = update_res.json()
    assert updated_data["default_warranty_days"] == 15
    assert updated_data["environment"] == "production"
    assert updated_data["service_description"] == "Curso completo de Programação"

def test_clean_fiscal_settings_have_no_prefilled_defaults():
    """Valida que configurações fiscais sem dados informados não trazem códigos pré-preenchidos."""
    db = TestingSessionLocal()
    try:
        settings = db.query(FiscalSetting).first()
        settings.municipal_service_code = None
        settings.cnae_code = None
        settings.service_description = None
        settings.company_id = None
        settings.api_key = None
        db.commit()
    finally:
        db.close()

    res = client.get("/api/v1/fiscal/settings")
    assert res.status_code == 200
    data = res.json()
    assert data["municipal_service_code"] is None
    assert data["cnae_code"] is None
    assert data["service_description"] is None
    assert data["company_id"] is None
    assert data["api_key_masked"] is None

def test_schedule_invoice_for_order_with_warranty():
    db = TestingSessionLocal()
    try:
        product = Product(
            name="Curso Avançado",
            slug="curso-avancado",
            price_brl=497.0,
            is_active=True,
            warranty_days=7,
            enable_invoice_emission=True
        )
        db.add(product)
        db.commit()
        db.refresh(product)

        order = Order(
            order_code="ORD-TEST-FISCAL-001",
            product_id=product.id,
            customer_name="Comprador Fiscal",
            customer_email="fiscal@teste.com",
            customer_cpf="123.456.789-00",
            customer_phone="11999998888",
            amount_brl=497.0,
            status="paid",
            payment_method="pix",
            gateway_name="pagarme"
        )
        db.add(order)
        db.commit()
        db.refresh(order)

        # Agenda a nota
        invoice = EnotasService.schedule_invoice_for_order(db, order)
        assert invoice is not None
        assert invoice.status == "scheduled"
        assert invoice.amount_brl == 497.0
        assert invoice.buyer_name == "Comprador Fiscal"
        assert invoice.buyer_document == "123.456.789-00"

        # Verifica se scheduled_for está por volta de 7 dias no futuro
        now_utc = datetime.now(timezone.utc)
        diff_days = (invoice.scheduled_for.replace(tzinfo=timezone.utc) - now_utc).days
        assert diff_days == 7 or diff_days == 6

        # Idempotência: agendar novamente retorna o mesmo
        second_call = EnotasService.schedule_invoice_for_order(db, order)
        assert second_call.id == invoice.id
    finally:
        db.close()

def test_cancel_invoice_on_refund():
    db = TestingSessionLocal()
    try:
        product = Product(
            name="Produto Garantia",
            slug="produto-garantia",
            price_brl=100.0,
            is_active=True,
            warranty_days=7,
            enable_invoice_emission=True
        )
        db.add(product)
        db.commit()
        db.refresh(product)

        order = Order(
            order_code="ORD-TEST-REFUND-002",
            product_id=product.id,
            customer_name="Cliente Arrependido",
            customer_email="cliente@arrependido.com",
            customer_cpf="987.654.321-11",
            customer_phone="11988887777",
            amount_brl=100.0,
            status="paid",
            payment_method="credit_card",
            gateway_name="pagarme"
        )
        db.add(order)
        db.commit()
        db.refresh(order)

        invoice = EnotasService.schedule_invoice_for_order(db, order)
        assert invoice.status == "scheduled"

        # Cancela por reembolso
        canceled = EnotasService.cancel_invoice_for_order(db, order, "Cliente pediu estorno em 3 dias")
        assert canceled is not None
        assert canceled.status == "canceled"
        assert canceled.canceled_at is not None
        assert "Cliente pediu estorno em 3 dias" in canceled.error_message
    finally:
        db.close()

def test_manually_issue_and_process_scheduled_invoices():
    db = TestingSessionLocal()
    try:
        product = Product(
            name="Mentoria VIP",
            slug="mentoria-vip",
            price_brl=1500.0,
            is_active=True,
            warranty_days=30,
            enable_invoice_emission=True
        )
        db.add(product)
        db.commit()
        db.refresh(product)

        order = Order(
            order_code="ORD-TEST-VIP-003",
            product_id=product.id,
            customer_name="Aluno VIP",
            customer_email="vip@teste.com",
            customer_cpf="111.222.333-44",
            customer_phone="11977776666",
            amount_brl=1500.0,
            status="paid",
            payment_method="credit_card",
            gateway_name="pagarme"
        )
        db.add(order)
        db.commit()
        db.refresh(order)

        invoice = EnotasService.schedule_invoice_for_order(db, order)
        assert invoice.status == "scheduled"

        # Emissão manual antes do fim dos 30 dias
        res = client.post(f"/api/v1/fiscal/invoices/{invoice.id}/issue-now")
        assert res.status_code == 200
        data = res.json()
        assert data["success"] is True
        assert data["status"] == "issued"
        assert data["invoice_number"] is not None

        # Processar agendadas vencidas (passamos uma que já venceu)
        order_expired = Order(
            order_code="ORD-TEST-EXPIRED-004",
            product_id=product.id,
            customer_name="Aluno Vencido",
            customer_email="vencido@teste.com",
            customer_cpf="555.666.777-88",
            customer_phone="11955554444",
            amount_brl=200.0,
            status="paid",
            payment_method="pix",
            gateway_name="pagarme"
        )
        db.add(order_expired)
        db.commit()
        db.refresh(order_expired)

        inv_expired = OrderInvoice(
            order_id=order_expired.id,
            provider="enotas",
            status="scheduled",
            amount_brl=200.0,
            scheduled_for=datetime.now(timezone.utc) - timedelta(days=1), # Já passou a data!
            buyer_name="Aluno Vencido",
            buyer_document="555.666.777-88",
            buyer_email="vencido@teste.com"
        )
        db.add(inv_expired)
        db.commit()

        # Dispara processamento
        proc_res = client.post("/api/v1/fiscal/process-scheduled")
        assert proc_res.status_code == 200
        proc_data = proc_res.json()
        assert proc_data["processed_count"] >= 1

        db.refresh(inv_expired)
        assert inv_expired.status == "issued"
        assert inv_expired.pdf_url is not None

        # Testa listagem com KPIs
        list_res = client.get("/api/v1/fiscal/invoices")
        assert list_res.status_code == 200
        list_data = list_res.json()
        assert list_data["total"] >= 2
        assert list_data["kpis"]["total_issued"] >= 2
        # Verifica se o pdf_url aponta para o endpoint interno
        issued_item = next((i for i in list_data["items"] if i["id"] == inv_expired.id), None)
        assert issued_item is not None
        assert f"/api/v1/fiscal/invoices/{inv_expired.id}/pdf" in issued_item["pdf_url"]

        # Testa visualização do PDF / DANFSE
        pdf_res = client.get(f"/api/v1/fiscal/invoices/{inv_expired.id}/pdf")
        assert pdf_res.status_code == 200
        assert "text/html" in pdf_res.headers.get("content-type", "")
        assert "Nota Fiscal de Serviços Eletrônica" in pdf_res.text
        assert "Aluno Vencido" in pdf_res.text
        assert inv_expired.invoice_number in pdf_res.text

        # 404 para ID inexistente
        not_found_res = client.get("/api/v1/fiscal/invoices/999999/pdf")
        assert not_found_res.status_code == 404
    finally:
        db.close()
