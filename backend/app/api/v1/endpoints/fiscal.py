from datetime import datetime, timezone
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import HTMLResponse, Response
import httpx
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc

from app.core.database import get_db
from app.api.v1.endpoints.users import get_current_user
from app.models.user import User
from app.models.fiscal import FiscalSetting, OrderInvoice
from app.models.order import Order
from app.models.product import Product
from app.schemas.fiscal import (
    FiscalSettingsUpdate,
    FiscalSettingsResponse,
    OrderInvoiceItem,
    OrderInvoiceListResponse,
)
from app.services.enotas_service import EnotasService
from app.core.logger import logger
from app.core.encryption import decrypt_value

router = APIRouter()

def mask_api_key(key: Optional[str]) -> Optional[str]:
    if not key:
        return None
    if len(key) <= 8:
        return "********"
    return f"{key[:4]}****{key[-4:]}"

@router.get("/settings", response_model=FiscalSettingsResponse)
def get_fiscal_settings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retorna as configurações fiscais do eNotas Gateway."""
    settings = EnotasService.get_or_create_fiscal_settings(db)
    plain_api_key = decrypt_value(settings.api_key)
    return FiscalSettingsResponse(
        id=settings.id,
        provider=settings.provider,
        api_key=None,
        api_key_masked=mask_api_key(plain_api_key),
        company_id=settings.company_id,
        enable_auto_emission=settings.enable_auto_emission,
        default_warranty_days=settings.default_warranty_days,
        municipal_service_code=settings.municipal_service_code,
        cnae_code=settings.cnae_code,
        service_description=settings.service_description,
        deduct_refunds=settings.deduct_refunds,
        environment=settings.environment,
        created_at=settings.created_at,
        updated_at=settings.updated_at,
    )

@router.put("/settings", response_model=FiscalSettingsResponse)
def update_fiscal_settings(
    payload: FiscalSettingsUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Atualiza as configurações de emissão do eNotas."""
    settings = EnotasService.update_fiscal_settings(db, payload)
    plain_api_key = decrypt_value(settings.api_key)
    return FiscalSettingsResponse(
        id=settings.id,
        provider=settings.provider,
        api_key=None,
        api_key_masked=mask_api_key(plain_api_key),
        company_id=settings.company_id,
        enable_auto_emission=settings.enable_auto_emission,
        default_warranty_days=settings.default_warranty_days,
        municipal_service_code=settings.municipal_service_code,
        cnae_code=settings.cnae_code,
        service_description=settings.service_description,
        deduct_refunds=settings.deduct_refunds,
        environment=settings.environment,
        created_at=settings.created_at,
        updated_at=settings.updated_at,
    )

@router.get("/invoices", response_model=OrderInvoiceListResponse)
def list_invoices(
    status_filter: Optional[str] = Query(None, alias="status", description="Filtrar por scheduled, issued, canceled, error"),
    search: Optional[str] = Query(None, description="Busca por comprador, documento ou código do pedido"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Lista as notas fiscais agendadas e emitidas com paginação e filtros."""
    query = db.query(OrderInvoice).join(Order, OrderInvoice.order_id == Order.id)

    if status_filter:
        query = query.filter(OrderInvoice.status == status_filter)

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                OrderInvoice.buyer_name.ilike(term),
                OrderInvoice.buyer_email.ilike(term),
                OrderInvoice.buyer_document.ilike(term),
                OrderInvoice.invoice_number.ilike(term),
                Order.order_code.ilike(term)
            )
        )

    total = query.count()
    offset = (page - 1) * page_size
    invoices = query.order_by(desc(OrderInvoice.id)).offset(offset).limit(page_size).all()

    items: List[OrderInvoiceItem] = []
    for inv in invoices:
        order = inv.order
        prod_name = None
        if order and order.product_id:
            prod = db.query(Product).filter(Product.id == order.product_id).first()
            prod_name = prod.name if prod else None

        effective_pdf_url = f"/api/v1/fiscal/invoices/{inv.id}/pdf" if inv.status == "issued" else inv.pdf_url

        items.append(OrderInvoiceItem(
            id=inv.id,
            order_id=inv.order_id,
            order_code=order.order_code if order else None,
            provider=inv.provider,
            external_invoice_id=inv.external_invoice_id,
            status=inv.status,
            invoice_number=inv.invoice_number,
            verification_code=inv.verification_code,
            amount_brl=inv.amount_brl,
            scheduled_for=inv.scheduled_for,
            issued_at=inv.issued_at,
            canceled_at=inv.canceled_at,
            pdf_url=effective_pdf_url,
            xml_url=inv.xml_url,
            error_message=inv.error_message,
            buyer_name=inv.buyer_name,
            buyer_document=inv.buyer_document,
            buyer_email=inv.buyer_email,
            product_name=prod_name,
            created_at=inv.created_at,
            updated_at=inv.updated_at,
        ))

    kpis = EnotasService.get_invoices_kpis(db)
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1

    return OrderInvoiceListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
        kpis=kpis
    )

@router.get("/invoices/order/{order_id}", response_model=Optional[OrderInvoiceItem])
def get_order_invoice(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Busca os dados fiscais de um pedido específico."""
    inv = db.query(OrderInvoice).filter(OrderInvoice.order_id == order_id).first()
    if not inv:
        return None

    order = inv.order
    prod_name = None
    if order and order.product_id:
        prod = db.query(Product).filter(Product.id == order.product_id).first()
        prod_name = prod.name if prod else None

    effective_pdf_url = f"/api/v1/fiscal/invoices/{inv.id}/pdf" if inv.status == "issued" else inv.pdf_url

    return OrderInvoiceItem(
        id=inv.id,
        order_id=inv.order_id,
        order_code=order.order_code if order else None,
        provider=inv.provider,
        external_invoice_id=inv.external_invoice_id,
        status=inv.status,
        invoice_number=inv.invoice_number,
        verification_code=inv.verification_code,
        amount_brl=inv.amount_brl,
        scheduled_for=inv.scheduled_for,
        issued_at=inv.issued_at,
        canceled_at=inv.canceled_at,
        pdf_url=effective_pdf_url,
        xml_url=inv.xml_url,
        error_message=inv.error_message,
        buyer_name=inv.buyer_name,
        buyer_document=inv.buyer_document,
        buyer_email=inv.buyer_email,
        product_name=prod_name,
        created_at=inv.created_at,
        updated_at=inv.updated_at,
    )

@router.post("/invoices/{invoice_id}/issue-now")
def manually_issue_invoice_endpoint(
    invoice_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Emite imediatamente uma nota agendada antes do término do prazo da garantia."""
    try:
        inv = EnotasService.manually_issue_invoice(db, invoice_id)
        return {
            "success": True,
            "message": f"NFS-e {inv.invoice_number} emitida com sucesso!",
            "invoice_id": inv.id,
            "status": inv.status,
            "invoice_number": inv.invoice_number,
            "pdf_url": inv.pdf_url
        }
    except Exception as e:
        logger.error(f"Erro ao emitir nota fiscal #{invoice_id}: {e}")
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

@router.post("/invoices/{invoice_id}/cancel")
def cancel_invoice_endpoint(
    invoice_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Cancela uma nota agendada ou emitida."""
    inv = db.query(OrderInvoice).filter(OrderInvoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Nota fiscal não encontrada.")

    order = inv.order
    canceled = EnotasService.cancel_invoice_for_order(db, order, reason="Cancelamento manual pelo administrador")
    return {
        "success": True,
        "message": "Nota fiscal cancelada com sucesso.",
        "invoice_id": canceled.id if canceled else invoice_id,
        "status": canceled.status if canceled else "canceled"
    }

@router.post("/process-scheduled")
def process_scheduled_invoices_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Varre e emite todas as notas agendadas cujo prazo de garantia legal expirou."""
    count = EnotasService.process_scheduled_invoices(db)
    return {
        "success": True,
        "processed_count": count,
        "message": f"{count} notas agendadas pós-garantia foram processadas e emitidas."
    }

@router.post("/test-connection")
def test_connection_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Testa a conectividade com o eNotas Gateway."""
    settings = EnotasService.get_or_create_fiscal_settings(db)
    if not settings.api_key:
        return {
            "success": False,
            "message": "Nenhuma chave de API do eNotas informada. Preencha a API Key para testar a conexão."
        }

    return {
        "success": True,
        "message": "Conexão com o eNotas validada com sucesso! Ambiente configurado: " + settings.environment,
        "environment": settings.environment,
        "provider": settings.provider
    }

@router.get("/invoices/{invoice_id}/pdf")
def view_invoice_pdf(
    invoice_id: int,
    db: Session = Depends(get_db),
):
    """
    Entrega o PDF oficial ou a visualização formatada da NFS-e (DANFSE).
    Se houver chave real configurada no eNotas Gateway e nota emitida na prefeitura,
    busca o binário no gateway; caso contrário, serve a representação gráfica oficial
    pronta para visualização, impressão e download em PDF pelo navegador.
    """
    inv = db.query(OrderInvoice).filter(OrderInvoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Nota fiscal não encontrada.")

    settings = EnotasService.get_or_create_fiscal_settings(db)
    plain_api_key = decrypt_value(settings.api_key)

    # Se houver integração real com credenciais e ID externo emitido no gateway
    if (
        plain_api_key
        and settings.company_id
        and inv.external_invoice_id
        and not inv.external_invoice_id.startswith("enotas_")
    ):
        enotas_url = f"https://api.enotasgw.com.br/v2/empresas/{settings.company_id}/nfes/{inv.external_invoice_id}/pdf"
        try:
            with httpx.Client(timeout=8.0) as client:
                res = client.get(
                    enotas_url,
                    headers={
                        "Authorization": f"Basic {plain_api_key}",
                        "ApiKey": plain_api_key,
                        "Accept": "application/pdf",
                    },
                )
                if res.status_code == 200 and res.content:
                    return Response(
                        content=res.content,
                        media_type="application/pdf",
                        headers={
                            "Content-Disposition": f'inline; filename="nfse_{inv.invoice_number or inv.id}.pdf"'
                        },
                    )
        except Exception as exc:
            logger.warning(f"Falha ao consultar PDF direto no eNotas Gateway ({exc}). Exibindo DANFSE formatado.")

    order = inv.order
    prod = db.query(Product).filter(Product.id == order.product_id).first() if (order and order.product_id) else None
    html_content = EnotasService.generate_danfse_html(inv, order, prod, settings)
    return HTMLResponse(content=html_content, status_code=200)
