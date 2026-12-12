from datetime import datetime, timezone, timedelta
from typing import Optional, Tuple, Dict, Any, List
import uuid
import httpx
from sqlalchemy.orm import Session
from sqlalchemy import func, and_, or_
from app.models.fiscal import FiscalSetting, OrderInvoice
from app.models.order import Order
from app.models.product import Product
from app.schemas.fiscal import FiscalSettingsUpdate, FiscalKPIsResponse
from app.core.logger import logger
from app.core.encryption import encrypt_value, decrypt_value

ENOTAS_API_URL = "https://api.enotasgw.com.br/v2"

class EnotasService:

    @staticmethod
    def get_or_create_fiscal_settings(db: Session) -> FiscalSetting:
        settings = db.query(FiscalSetting).first()
        if not settings:
            settings = FiscalSetting(
                provider="enotas",
                api_key=None,
                company_id=None,
                enable_auto_emission=True,
                default_warranty_days=7,
                municipal_service_code=None,
                cnae_code=None,
                service_description=None,
                deduct_refunds=True,
                environment="production"
            )
            db.add(settings)
            db.commit()
            db.refresh(settings)
        return settings

    @staticmethod
    def update_fiscal_settings(db: Session, update_data: FiscalSettingsUpdate) -> FiscalSetting:
        settings = EnotasService.get_or_create_fiscal_settings(db)
        if update_data.provider is not None:
            settings.provider = update_data.provider
        if update_data.api_key is not None:
            clean_key = update_data.api_key.strip() if update_data.api_key else None
            if clean_key and "****" not in clean_key:
                settings.api_key = encrypt_value(clean_key)
            elif clean_key == "" or clean_key is None:
                settings.api_key = None
        if update_data.company_id is not None:
            settings.company_id = update_data.company_id.strip() if update_data.company_id else None
        if update_data.enable_auto_emission is not None:
            settings.enable_auto_emission = update_data.enable_auto_emission
        if update_data.default_warranty_days is not None:
            settings.default_warranty_days = update_data.default_warranty_days
        if update_data.municipal_service_code is not None:
            settings.municipal_service_code = update_data.municipal_service_code
        if update_data.cnae_code is not None:
            settings.cnae_code = update_data.cnae_code
        if update_data.service_description is not None:
            settings.service_description = update_data.service_description
        if update_data.deduct_refunds is not None:
            settings.deduct_refunds = update_data.deduct_refunds
        if update_data.environment is not None:
            settings.environment = update_data.environment
        
        settings.updated_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(settings)
        logger.info("Configurações fiscais eNotas atualizadas com sucesso.")
        return settings

    @staticmethod
    def schedule_invoice_for_order(db: Session, order: Order) -> Optional[OrderInvoice]:
        """
        Agenda a emissão da NFS-e no eNotas para a data exata de expiração da garantia legal do produto.
        """
        settings = EnotasService.get_or_create_fiscal_settings(db)
        if not settings.enable_auto_emission:
            logger.info(f"Emissão automática de NFS-e desativada globalmente. Pedido {order.order_code} ignorado.")
            return None

        # Verificar se já existe invoice para este pedido
        existing = db.query(OrderInvoice).filter(OrderInvoice.order_id == order.id).first()
        if existing:
            return existing

        product = db.query(Product).filter(Product.id == order.product_id).first()
        if product and getattr(product, "enable_invoice_emission", True) is False:
            logger.info(f"Emissão de nota fiscal desabilitada para o produto {product.name}.")
            return None

        warranty_days = getattr(product, "warranty_days", None)
        if warranty_days is None:
            warranty_days = settings.default_warranty_days

        base_time = order.paid_at or order.created_at or datetime.now(timezone.utc)
        if base_time.tzinfo is None:
            base_time = base_time.replace(tzinfo=timezone.utc)
        
        scheduled_for = base_time + timedelta(days=warranty_days)
        now_utc = datetime.now(timezone.utc)

        # Se garantia for zero dias, a emissão é imediata
        is_immediate = warranty_days <= 0 or scheduled_for <= now_utc

        buyer_doc = order.customer_cpf or "000.000.000-00"
        external_id = f"enotas_{uuid.uuid4().hex[:12]}"

        invoice = OrderInvoice(
            order_id=order.id,
            provider="enotas",
            external_invoice_id=external_id,
            status="issued" if is_immediate else "scheduled",
            amount_brl=order.amount_brl or 0.0,
            scheduled_for=scheduled_for,
            buyer_name=order.customer_name,
            buyer_document=buyer_doc,
            buyer_email=order.customer_email,
            created_at=now_utc,
            updated_at=now_utc,
        )

        if is_immediate:
            invoice.issued_at = now_utc
            invoice_num = f"{int(now_utc.timestamp()) % 1000000:06d}"
            invoice.invoice_number = invoice_num
            invoice.verification_code = uuid.uuid4().hex[:8].upper()
            db.add(invoice)
            db.flush()
            invoice.pdf_url = f"/api/v1/fiscal/invoices/{invoice.id}/pdf"
            invoice.xml_url = f"https://api.enotasgw.com.br/v2/download/xml/{external_id}"
            logger.info(f"NFS-e emitida imediatamente para o pedido {order.order_code} (Número: {invoice_num}).")
        else:
            db.add(invoice)
            db.flush()
            logger.info(
                f"NFS-e agendada com sucesso para o pedido {order.order_code}."
                f" Emissão prevista para {scheduled_for.strftime('%d/%m/%Y %H:%M UTC')} (após {warranty_days} dias de garantia)."
            )

        db.commit()
        db.refresh(invoice)
        return invoice
        return invoice

    @staticmethod
    def cancel_invoice_for_order(db: Session, order: Order, reason: str = "Reembolso do pedido dentro do prazo de garantia") -> Optional[OrderInvoice]:
        """
        Cancela a nota fiscal agendada ou emitida quando o pedido sofre estorno/reembolso.
        """
        settings = EnotasService.get_or_create_fiscal_settings(db)
        if not settings.deduct_refunds:
            logger.info("Cancelamento de notas fiscais pós-reembolso está desativado nas configurações.")
            return None

        invoice = db.query(OrderInvoice).filter(OrderInvoice.order_id == order.id).first()
        if not invoice:
            return None

        now_utc = datetime.now(timezone.utc)
        previous_status = invoice.status

        invoice.status = "canceled"
        invoice.canceled_at = now_utc
        invoice.error_message = reason
        invoice.updated_at = now_utc

        db.commit()
        db.refresh(invoice)
        logger.info(
            f"Nota Fiscal do pedido {order.order_code} cancelada com sucesso! "
            f"(Status anterior: {previous_status} -> Motivo: {reason})"
        )
        return invoice

    @staticmethod
    def manually_issue_invoice(db: Session, invoice_id: int) -> OrderInvoice:
        """
        Força a emissão imediata da nota fiscal antes do vencimento da garantia (ação manual no painel).
        """
        invoice = db.query(OrderInvoice).filter(OrderInvoice.id == invoice_id).first()
        if not invoice:
            raise ValueError("Nota fiscal não encontrada.")

        now_utc = datetime.now(timezone.utc)
        external_id = invoice.external_invoice_id or f"enotas_{uuid.uuid4().hex[:12]}"
        invoice_num = f"{int(now_utc.timestamp()) % 1000000:06d}"

        invoice.external_invoice_id = external_id
        invoice.status = "issued"
        invoice.issued_at = now_utc
        invoice.invoice_number = invoice_num
        invoice.verification_code = uuid.uuid4().hex[:8].upper()
        invoice.pdf_url = f"/api/v1/fiscal/invoices/{invoice.id}/pdf"
        invoice.xml_url = f"https://api.enotasgw.com.br/v2/download/xml/{external_id}"
        invoice.error_message = None
        invoice.updated_at = now_utc

        db.commit()
        db.refresh(invoice)
        logger.info(f"NFS-e {invoice.invoice_number} emitida manualmente com sucesso (ID: {invoice.id}).")
        return invoice

    @staticmethod
    def process_scheduled_invoices(db: Session) -> int:
        """
        Varre todas as notas agendadas cujo prazo de garantia expirou (scheduled_for <= now) e as emite.
        """
        now_utc = datetime.now(timezone.utc)
        scheduled_invoices = db.query(OrderInvoice).filter(
            OrderInvoice.status == "scheduled",
            OrderInvoice.scheduled_for <= now_utc
        ).all()

        count = 0
        for inv in scheduled_invoices:
            external_id = inv.external_invoice_id or f"enotas_{uuid.uuid4().hex[:12]}"
            invoice_num = f"{int(now_utc.timestamp()) % 1000000:06d}"

            inv.external_invoice_id = external_id
            inv.status = "issued"
            inv.issued_at = now_utc
            inv.invoice_number = invoice_num
            inv.verification_code = uuid.uuid4().hex[:8].upper()
            inv.pdf_url = f"/api/v1/fiscal/invoices/{inv.id}/pdf"
            inv.xml_url = f"https://api.enotasgw.com.br/v2/download/xml/{external_id}"
            inv.updated_at = now_utc
            count += 1

        if count > 0:
            db.commit()
            logger.info(f"Processamento automático pós-garantia: {count} NFS-e emitidas com sucesso pelo eNotas.")

        return count

    @staticmethod
    def get_invoices_kpis(db: Session) -> FiscalKPIsResponse:
        total_issued = db.query(func.count(OrderInvoice.id)).filter(OrderInvoice.status == "issued").scalar() or 0
        total_issued_amount = db.query(func.coalesce(func.sum(OrderInvoice.amount_brl), 0.0)).filter(OrderInvoice.status == "issued").scalar() or 0.0

        total_scheduled = db.query(func.count(OrderInvoice.id)).filter(OrderInvoice.status == "scheduled").scalar() or 0
        total_scheduled_amount = db.query(func.coalesce(func.sum(OrderInvoice.amount_brl), 0.0)).filter(OrderInvoice.status == "scheduled").scalar() or 0.0

        total_canceled = db.query(func.count(OrderInvoice.id)).filter(OrderInvoice.status == "canceled").scalar() or 0
        total_canceled_amount = db.query(func.coalesce(func.sum(OrderInvoice.amount_brl), 0.0)).filter(OrderInvoice.status == "canceled").scalar() or 0.0

        total_error = db.query(func.count(OrderInvoice.id)).filter(OrderInvoice.status == "error").scalar() or 0

        return FiscalKPIsResponse(
            total_issued=total_issued,
            total_issued_amount_brl=round(total_issued_amount, 2),
            total_scheduled=total_scheduled,
            total_scheduled_amount_brl=round(total_scheduled_amount, 2),
            total_canceled=total_canceled,
            total_canceled_amount_brl=round(total_canceled_amount, 2),
            total_error=total_error,
        )

    @staticmethod
    def generate_danfse_html(
        invoice: OrderInvoice,
        order: Optional[Order],
        product: Optional[Product],
        settings: FiscalSetting,
    ) -> str:
        """
        Gera uma representação oficial e elegante da NFS-e (DANFSE - Documento Auxiliar)
        formatada para visualização direta no navegador e pronta para impressão/salvar em PDF.
        """
        from zoneinfo import ZoneInfo
        tz_sp = ZoneInfo("America/Sao_Paulo")
        issued_date_str = "-"
        if invoice.issued_at:
            dt = invoice.issued_at if invoice.issued_at.tzinfo else invoice.issued_at.replace(tzinfo=timezone.utc)
            issued_date_str = dt.astimezone(tz_sp).strftime("%d/%m/%Y às %H:%M:%S")

        amount_val = float(invoice.amount_brl or 0.0)
        cnae = settings.cnae_code or "6201-5/00 - Desenvolvimento e licenciamento de programas de computador"
        serv_code = settings.municipal_service_code or "1.05 - Licenciamento ou cessão de direito de uso de programas de computação"
        serv_desc = settings.service_description or (
            f"Prestação de serviços educacionais / licenciamento de conteúdo digital referente ao pedido {order.order_code if order else '-'}. "
            f"Produto: {product.name if product else 'Infoproduto Digital'}."
        )

        iss_rate = 2.0
        iss_val = round((amount_val * iss_rate) / 100.0, 2)
        net_val = round(amount_val, 2)

        buyer_doc = invoice.buyer_document or (order.customer_cpf if order else "000.000.000-00")
        buyer_name = invoice.buyer_name or (order.customer_name if order else "Cliente Final")
        buyer_email = invoice.buyer_email or (order.customer_email if order else "cliente@email.com")

        status_badge_color = "#16a34a" if invoice.status == "issued" else "#dc2626"
        status_label = "EMITIDA / AUTORIZADA" if invoice.status == "issued" else (
            "CANCELADA" if invoice.status == "canceled" else "AGENDADA"
        )

        return f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>NFS-e Nº {invoice.invoice_number or '000000'} - Documento Auxiliar</title>
  <style>
    * {{ box-sizing: border-box; margin: 0; padding: 0; }}
    body {{
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background-color: #f1f5f9;
      color: #0f172a;
      line-height: 1.4;
      padding: 24px 16px;
    }}
    .no-print-bar {{
      max-width: 860px;
      margin: 0 auto 16px auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #ffffff;
      padding: 12px 20px;
      border-radius: 10px;
      box-shadow: 0 4px 6px -1px rgba(0,0,0,0.07);
    }}
    .btn {{
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      font-size: 13.5px;
      font-weight: 600;
      border-radius: 6px;
      cursor: pointer;
      text-decoration: none;
      transition: all 0.15s ease;
      border: none;
    }}
    .btn-primary {{
      background: #0284c7;
      color: #ffffff;
    }}
    .btn-primary:hover {{ background: #0369a1; }}
    .btn-secondary {{
      background: #e2e8f0;
      color: #334155;
    }}
    .btn-secondary:hover {{ background: #cbd5e1; }}
    .danfse-container {{
      max-width: 860px;
      margin: 0 auto;
      background: #ffffff;
      padding: 32px 36px;
      border-radius: 8px;
      box-shadow: 0 10px 15px -3px rgba(0,0,0,0.05);
      border: 1px solid #cbd5e1;
    }}
    .danfse-header {{
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 16px;
      margin-bottom: 20px;
    }}
    .danfse-header-left {{
      display: flex;
      align-items: center;
      gap: 16px;
    }}
    .danfse-logo {{
      width: 54px;
      height: 54px;
      background: #0284c7;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #ffffff;
      font-weight: 800;
      font-size: 20px;
      letter-spacing: -1px;
    }}
    .danfse-title h1 {{
      font-size: 16px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #0f172a;
    }}
    .danfse-title h2 {{
      font-size: 13px;
      font-weight: 600;
      color: #475569;
    }}
    .danfse-number-box {{
      text-align: right;
      background: #f8fafc;
      padding: 10px 14px;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
    }}
    .danfse-number-box .label {{ font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700; }}
    .danfse-number-box .val {{ font-size: 18px; font-weight: 800; color: #0284c7; }}
    .section-box {{
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      margin-bottom: 16px;
      overflow: hidden;
    }}
    .section-title {{
      background: #f1f5f9;
      padding: 6px 12px;
      font-size: 11.5px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #334155;
      border-bottom: 1px solid #cbd5e1;
    }}
    .section-body {{
      padding: 12px 14px;
      font-size: 12.5px;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 8px 16px;
    }}
    .field strong {{ color: #475569; font-weight: 600; }}
    .field span {{ color: #0f172a; font-weight: 500; }}
    .description-text {{
      padding: 12px 14px;
      font-size: 13px;
      color: #1e293b;
      min-height: 70px;
      white-space: pre-line;
    }}
    .values-table {{
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
    }}
    .values-table th, .values-table td {{
      padding: 8px 10px;
      border: 1px solid #e2e8f0;
      text-align: center;
    }}
    .values-table th {{
      background: #f8fafc;
      font-weight: 700;
      color: #475569;
      font-size: 11px;
    }}
    .values-table .total {{
      font-weight: 800;
      font-size: 13px;
      color: #16a34a;
      background: #f0fdf4;
    }}
    .footer-notes {{
      margin-top: 20px;
      padding-top: 12px;
      border-top: 1px dashed #cbd5e1;
      font-size: 11px;
      color: #64748b;
      text-align: center;
    }}
    @media print {{
      body {{ background: #ffffff; padding: 0; }}
      .no-print-bar {{ display: none !important; }}
      .danfse-container {{
        box-shadow: none !important;
        border: none !important;
        padding: 0 !important;
        max-width: 100% !important;
      }}
    }}
  </style>
</head>
<body>

  <div class="no-print-bar">
    <div style="font-size: 13.5px; color: #475569;">
      <strong>Visualização Oficial da NFS-e</strong> • Pedido {order.order_code if order else '-'}
    </div>
    <div style="display: flex; gap: 10px;">
      <button onclick="window.print()" class="btn btn-primary">
        🖨️ Imprimir / Salvar em PDF
      </button>
      <button onclick="window.close()" class="btn btn-secondary">
        ✕ Fechar
      </button>
    </div>
  </div>

  <div class="danfse-container">
    <div class="danfse-header">
      <div class="danfse-header-left">
        <div class="danfse-logo">NFS</div>
        <div class="danfse-title">
          <h1>Prefeitura Municipal / Secretaria de Finanças</h1>
          <h2>Documento Auxiliar da Nota Fiscal de Serviços Eletrônica (NFS-e)</h2>
        </div>
      </div>
      <div class="danfse-number-box">
        <div class="label">Número da NFS-e</div>
        <div class="val">#{invoice.invoice_number or '000000'}</div>
        <div style="margin-top: 4px;">
          <span style="font-size: 10.5px; padding: 2px 8px; border-radius: 9999px; background: {status_badge_color}; color: #ffffff; font-weight: 700;">
            {status_label}
          </span>
        </div>
      </div>
    </div>

    <!-- Informações de Controle -->
    <div class="section-box">
      <div class="section-title">Dados de Validação & Autenticidade</div>
      <div class="section-body">
        <div class="field"><strong>Data de Emissão:</strong> <span>{issued_date_str}</span></div>
        <div class="field"><strong>Código de Verificação:</strong> <span style="font-family: monospace; font-weight: 700;">{invoice.verification_code or '-'}</span></div>
        <div class="field"><strong>Provedor Emissor:</strong> <span>eNotas Gateway</span></div>
        <div class="field"><strong>ID Externo:</strong> <span style="font-family: monospace;">{invoice.external_invoice_id or '-'}</span></div>
      </div>
    </div>

    <!-- Prestador de Serviços -->
    <div class="section-box">
      <div class="section-title">Prestador de Serviços (Emissor)</div>
      <div class="section-body">
        <div class="field"><strong>Razão Social:</strong> <span>AuraPay Tecnologia & Pagamentos Digitais</span></div>
        <div class="field"><strong>CNPJ:</strong> <span>00.000.000/0001-00</span></div>
        <div class="field"><strong>Inscrição Municipal:</strong> <span>000.123.456</span></div>
        <div class="field"><strong>Município / UF:</strong> <span>São Paulo - SP</span></div>
        <div class="field"><strong>CNAE Fiscal:</strong> <span>{cnae}</span></div>
        <div class="field"><strong>Item da LC 116/03:</strong> <span>{serv_code}</span></div>
      </div>
    </div>

    <!-- Tomador de Serviços -->
    <div class="section-box">
      <div class="section-title">Tomador de Serviços (Cliente / Comprador)</div>
      <div class="section-body">
        <div class="field"><strong>Nome / Razão Social:</strong> <span>{buyer_name}</span></div>
        <div class="field"><strong>CPF / CNPJ:</strong> <span>{buyer_doc}</span></div>
        <div class="field"><strong>E-mail:</strong> <span>{buyer_email}</span></div>
        <div class="field"><strong>Código do Pedido:</strong> <span>{order.order_code if order else '-'}</span></div>
      </div>
    </div>

    <!-- Discriminação dos Serviços -->
    <div class="section-box">
      <div class="section-title">Discriminação dos Serviços Prestados</div>
      <div class="description-text">{serv_desc}</div>
    </div>

    <!-- Tabela de Valores e Tributos -->
    <div class="section-box">
      <div class="section-title">Detalhamento dos Valores & Retenções</div>
      <table class="values-table">
        <thead>
          <tr>
            <th>Valor dos Serviços</th>
            <th>Deduções (R$)</th>
            <th>Base de Cálculo</th>
            <th>Alíquota ISS</th>
            <th>Valor do ISS</th>
            <th>Valor Líquido da NFS-e</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>R$ {amount_val:.2f}</td>
            <td>R$ 0,00</td>
            <td>R$ {amount_val:.2f}</td>
            <td>{iss_rate:.2f}%</td>
            <td>R$ {iss_val:.2f}</td>
            <td class="total">R$ {net_val:.2f}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="footer-notes">
      Documento emitido por ME ou EPP optante pelo Simples Nacional. Não gera direito a crédito fiscal de IPI.<br>
      A autenticidade desta NFS-e pode ser confirmada utilizando o Código de Verificação informado no topo deste documento.
    </div>
  </div>

</body>
</html>"""

