from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field, ConfigDict

class FiscalSettingsBase(BaseModel):
    provider: str = Field(default="enotas", description="Provedor de emissão fiscal")
    api_key: Optional[str] = Field(None, description="Chave de API do eNotas Gateway")
    company_id: Optional[str] = Field(None, description="ID da Empresa no eNotas")
    enable_auto_emission: bool = Field(default=True, description="Ativar emissão automática de notas")
    default_warranty_days: int = Field(default=7, ge=0, le=90, description="Dias de garantia padrão antes de emitir a nota")
    municipal_service_code: Optional[str] = Field(default=None, description="Código do serviço municipal")
    cnae_code: Optional[str] = Field(default=None, description="CNAE do emitente")
    service_description: Optional[str] = Field(default=None, description="Descrição padrão dos serviços na NFS-e")
    deduct_refunds: bool = Field(default=True, description="Cancelar agendamento automaticamente se houver reembolso")
    environment: str = Field(default="production", description="Ambiente: sandbox ou production")

class FiscalSettingsUpdate(BaseModel):
    provider: Optional[str] = None
    api_key: Optional[str] = None
    company_id: Optional[str] = None
    enable_auto_emission: Optional[bool] = None
    default_warranty_days: Optional[int] = Field(None, ge=0, le=90)
    municipal_service_code: Optional[str] = None
    cnae_code: Optional[str] = None
    service_description: Optional[str] = None
    deduct_refunds: Optional[bool] = None
    environment: Optional[str] = None

class FiscalSettingsResponse(FiscalSettingsBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    api_key_masked: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class OrderInvoiceItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    order_id: int
    order_code: Optional[str] = None
    provider: str
    external_invoice_id: Optional[str] = None
    status: str
    invoice_number: Optional[str] = None
    verification_code: Optional[str] = None
    amount_brl: float
    scheduled_for: datetime
    issued_at: Optional[datetime] = None
    canceled_at: Optional[datetime] = None
    pdf_url: Optional[str] = None
    xml_url: Optional[str] = None
    error_message: Optional[str] = None
    buyer_name: str
    buyer_document: Optional[str] = None
    buyer_email: str
    product_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class FiscalKPIsResponse(BaseModel):
    total_issued: int = 0
    total_issued_amount_brl: float = 0.0
    total_scheduled: int = 0
    total_scheduled_amount_brl: float = 0.0
    total_canceled: int = 0
    total_canceled_amount_brl: float = 0.0
    total_error: int = 0

class OrderInvoiceListResponse(BaseModel):
    items: List[OrderInvoiceItem]
    total: int
    page: int
    page_size: int
    total_pages: int
    kpis: FiscalKPIsResponse
