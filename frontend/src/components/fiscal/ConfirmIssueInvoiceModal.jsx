import React from 'react';
import { Zap, X, Loader2 } from 'lucide-react';

export default function ConfirmIssueInvoiceModal({
  isOpen,
  invoice,
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!isOpen || !invoice) return null;

  return (
    <div
      className="fiscal-modal-backdrop"
      data-testid="issue-confirmation-modal"
      onClick={(e) => e.stopPropagation()}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(5px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        className="modal-content"
        data-testid="issue-confirmation-modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '460px',
          padding: '24px',
          color: '#0f172a',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '16px' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              backgroundColor: 'rgba(16, 185, 129, 0.12)',
              border: '1px solid #10b981',
              color: '#059669',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 12px auto',
            }}
          >
            <Zap size={24} />
          </div>
          <h3 style={{ margin: '0 0 6px 0', fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>
            Confirmar Emissão Imediata
          </h3>
          <p style={{ margin: '0 0 12px 0', fontSize: '13px', color: '#64748b', lineHeight: 1.5 }}>
            Deseja emitir agora a Nota Fiscal do pedido <strong>{invoice.order_code}</strong>?
          </p>

          <div
            style={{
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              padding: '10px 14px',
              textAlign: 'left',
              fontSize: '12.5px',
              color: '#334155',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            <div>
              <span style={{ color: '#64748b' }}>Comprador: </span>
              <strong>{invoice.buyer_name || 'Não informado'}</strong>
            </div>
            <div>
              <span style={{ color: '#64748b' }}>Valor da NFS-e: </span>
              <strong style={{ color: '#059669' }}>
                R$ {Number(invoice.amount_brl || 0).toFixed(2).replace('.', ',')}
              </strong>
            </div>
            {invoice.product_name && (
              <div>
                <span style={{ color: '#64748b' }}>Produto: </span>
                <span>{invoice.product_name}</span>
              </div>
            )}
          </div>

          <p style={{ margin: '12px 0 0 0', fontSize: '12px', color: '#94a3b8' }}>
            A NFS-e será transmitida ao eNotas e gerada na prefeitura imediatamente, sem esperar o fim da garantia.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            data-testid="btn-cancel-issue-modal"
            style={{
              flex: 1,
              padding: '10px 14px',
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              color: '#475569',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px',
            }}
          >
            <X size={15} />
            <span>Voltar</span>
          </button>
          <button
            type="button"
            onClick={() => onConfirm(invoice)}
            disabled={loading}
            data-testid="btn-confirm-issue-invoice"
            style={{
              flex: 1,
              padding: '10px 14px',
              backgroundColor: '#10b981',
              border: 'none',
              borderRadius: '8px',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
            }}
          >
            {loading ? (
              <>
                <Loader2 size={14} className="spinning-icon" />
                <span>Emitindo...</span>
              </>
            ) : (
              <>
                <Zap size={14} />
                <span>Sim, Emitir Agora</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
