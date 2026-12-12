from sqlalchemy import Column, Integer, String, Boolean, DateTime, Float, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from app.core.database import Base

def utc_now():
    return datetime.now(timezone.utc)

class FiscalSetting(Base):
    __tablename__ = "fiscal_settings"

    id = Column(Integer, primary_key=True, index=True)
    provider = Column(String(50), default="enotas", nullable=False)
    api_key = Column(String(255), nullable=True)
    company_id = Column(String(100), nullable=True)
    enable_auto_emission = Column(Boolean, default=True, nullable=False)
    default_warranty_days = Column(Integer, default=7, nullable=False)
    municipal_service_code = Column(String(50), nullable=True, default=None)
    cnae_code = Column(String(50), nullable=True, default=None)
    service_description = Column(String(255), nullable=True, default=None)
    deduct_refunds = Column(Boolean, default=True, nullable=False)
    environment = Column(String(20), default="production", nullable=False)
    created_at = Column(DateTime, default=utc_now, nullable=False)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now, nullable=False)

class OrderInvoice(Base):
    __tablename__ = "order_invoices"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)
    provider = Column(String(30), default="enotas", nullable=False)
    external_invoice_id = Column(String(100), nullable=True, index=True)
    status = Column(String(30), default="scheduled", nullable=False, index=True) # scheduled, processing, issued, canceled, error
    invoice_number = Column(String(50), nullable=True)
    verification_code = Column(String(50), nullable=True)
    amount_brl = Column(Float, nullable=False, default=0.0)
    scheduled_for = Column(DateTime, nullable=False, index=True)
    issued_at = Column(DateTime, nullable=True)
    canceled_at = Column(DateTime, nullable=True)
    pdf_url = Column(String(500), nullable=True)
    xml_url = Column(String(500), nullable=True)
    error_message = Column(Text, nullable=True)
    buyer_name = Column(String(150), nullable=False)
    buyer_document = Column(String(30), nullable=True)
    buyer_email = Column(String(150), nullable=False)
    created_at = Column(DateTime, default=utc_now, nullable=False)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now, nullable=False)

    order = relationship("Order", backref="invoice", uselist=False)
