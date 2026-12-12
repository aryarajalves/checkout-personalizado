import React from 'react';
import { AlertTriangle, Trash2, X, Loader2 } from 'lucide-react';

export default function ConfirmDeleteOfferModal({
  isOpen,
  offer,
  productName,
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!isOpen || !offer) return null;

  return (
    <div
      className="modal-backdrop-custom modal-overlay"
      data-testid="confirm-delete-offer-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.72)',
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10002,
      }}
    >
      <div
        className="modal-content confirm-delete-modal"
        data-testid="confirm-delete-offer-modal"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
        }}
      >
        <div className="confirm-delete-icon-wrapper">
          <AlertTriangle size={30} />
        </div>

        <h3 className="confirm-delete-title">
          Excluir Oferta
        </h3>

        <p className="confirm-delete-message">
          Tem certeza de que deseja excluir a oferta <strong>"{offer.name}"</strong>
          {productName ? <> do produto <strong>"{productName}"</strong></> : ''}?
          <span style={{ fontSize: '13px', color: '#94a3b8', display: 'block', marginTop: '8px' }}>
            O link de checkout <code>/pay/{offer.slug}</code> deixará de funcionar imediatamente.
          </span>
        </p>

        <div className="confirm-delete-actions">
          <button
            type="button"
            className="cancel-btn"
            onClick={onCancel}
            disabled={loading}
            data-testid="cancel-delete-offer-btn"
          >
            <X size={15} style={{ marginRight: '4px' }} />
            Cancelar
          </button>
          <button
            type="button"
            className="confirm-danger-btn"
            onClick={() => onConfirm(offer)}
            disabled={loading}
            data-testid="confirm-delete-offer-btn"
          >
            {loading ? (
              <>
                <Loader2 size={16} className="spinning-icon" />
                <span>Excluindo...</span>
              </>
            ) : (
              <>
                <Trash2 size={16} />
                <span>Sim, Excluir Oferta</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
