import React from 'react';
import { AlertTriangle, Trash2, X, Loader2 } from 'lucide-react';

export default function ConfirmDeleteSplitPartnerModal({
  isOpen,
  partnerName,
  percentage,
  productName,
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop-custom modal-overlay"
      data-testid="confirm-delete-split-partner-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.75)',
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10005,
      }}
    >
      <div
        className="modal-content confirm-delete-modal"
        data-testid="confirm-delete-split-partner-modal"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
        }}
      >
        <div className="confirm-delete-icon-wrapper">
          <AlertTriangle size={30} />
        </div>

        <h3 className="confirm-delete-title" data-testid="confirm-delete-split-partner-title">
          Remover Sócio do Split
        </h3>

        <p className="confirm-delete-message" data-testid="confirm-delete-split-partner-message">
          Tem certeza de que deseja remover o sócio <strong>"{partnerName || 'Sócio'}"</strong>
          {percentage !== undefined && percentage !== null ? ` (${percentage}%)` : ''}
          {productName ? <> da divisão de split do produto <strong>"{productName}"</strong></> : ''}?
          <span style={{ fontSize: '13px', color: '#94a3b8', display: 'block', marginTop: '8px' }}>
            Essa alteração só terá efeito permanente após clicar em <strong>"Salvar Split"</strong>.
          </span>
        </p>

        <div className="confirm-delete-actions">
          <button
            type="button"
            className="cancel-btn"
            onClick={onCancel}
            disabled={loading}
            data-testid="cancel-delete-split-partner-btn"
          >
            <X size={15} style={{ marginRight: '4px' }} />
            Cancelar
          </button>
          <button
            type="button"
            className="confirm-danger-btn"
            onClick={onConfirm}
            disabled={loading}
            data-testid="confirm-delete-split-partner-btn"
          >
            {loading ? (
              <>
                <Loader2 size={16} className="spinning-icon" />
                <span>Removendo...</span>
              </>
            ) : (
              <>
                <Trash2 size={16} />
                <span>Sim, Remover Sócio</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
