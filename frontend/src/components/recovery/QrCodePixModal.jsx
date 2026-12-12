import React, { useEffect } from 'react';
import { X, Copy, Check, QrCode } from 'lucide-react';

function getQrImageSrc(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://')
  ) {
    return trimmed;
  }
  return `data:image/png;base64,${trimmed}`;
}

/**
 * Pop-up centralizado para visualização do QR Code Pix e Código Copia e Cola.
 * Não fecha ao clicar fora (apenas via tecla ESC ou botão explícito).
 */
export default function QrCodePixModal({ order, isCopied, onCopyPix, onClose }) {
  useEffect(() => {
    if (!order) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [order, onClose]);

  if (!order) return null;

  const qrImageSrc = getQrImageSrc(order.qr_code_base64);
  const formattedAmount = Number(order.amount_brl || 0).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <div
      data-testid="qr-code-modal"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        data-testid="qr-code-modal-panel"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '440px',
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.35)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 20px',
            borderBottom: '1px solid #f1f5f9',
            backgroundColor: '#f8fafc',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <QrCode size={18} color="#0284c7" />
            <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, color: '#0f172a' }}>
              QR Code Pix - Pedido #{order.order_code}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar pop-up"
            data-testid="btn-close-qr-modal"
            style={{
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              width: '32px',
              height: '32px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#64748b',
              cursor: 'pointer',
            }}
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ padding: '20px', textAlign: 'center' }}>
          <p style={{ margin: '0 0 16px', fontSize: '13.5px', color: '#475569' }}>
            Cliente: <strong style={{ color: '#0f172a' }}>{order.customer_name}</strong> • Valor:{' '}
            <strong style={{ color: '#0284c7' }}>R$ {formattedAmount}</strong>
          </p>

          {qrImageSrc ? (
            <div
              style={{
                display: 'inline-flex',
                padding: '12px',
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                boxShadow: '0 2px 8px rgba(15, 23, 42, 0.06)',
                marginBottom: '16px',
              }}
            >
              <img
                src={qrImageSrc}
                alt="QR Code Pix"
                data-testid="qr-code-modal-image"
                style={{ width: '190px', height: '190px', objectFit: 'contain', display: 'block' }}
              />
            </div>
          ) : (
            <div
              style={{
                padding: '16px',
                marginBottom: '16px',
                backgroundColor: '#f8fafc',
                borderRadius: '10px',
                color: '#64748b',
                fontSize: '13px',
              }}
            >
              QR Code em imagem não disponível para este pedido.
            </div>
          )}

          {order.qr_code_text && (
            <div style={{ textAlign: 'left' }}>
              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                Código Pix Copia e Cola:
              </label>
              <textarea
                readOnly
                rows={3}
                value={order.qr_code_text}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  fontSize: '12px',
                  fontFamily: 'monospace',
                  color: '#1e293b',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  resize: 'none',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
              <button
                type="button"
                onClick={() => onCopyPix(order)}
                data-testid="btn-copy-qr-modal"
                style={{
                  marginTop: '10px',
                  width: '100%',
                  padding: '10px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: isCopied ? '#16a34a' : '#0284c7',
                  color: '#ffffff',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                {isCopied ? <Check size={16} /> : <Copy size={16} />}
                <span>{isCopied ? 'Código Copiado!' : 'Copiar Código Pix'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
