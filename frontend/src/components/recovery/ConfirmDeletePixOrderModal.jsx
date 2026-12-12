import React from 'react';
import { AlertTriangle, Trash2, X, Loader2 } from 'lucide-react';

export default function ConfirmDeletePixOrderModal({
  isOpen,
  order,
  selectedCount = 0,
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!isOpen) return null;

  const isBulk = selectedCount > 1 || (!order && selectedCount === 1);

  return (
    <div
      className="webhooks-modal-overlay"
      data-testid="confirm-delete-pix-modal-overlay"
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className="webhooks-modal-dialog"
        role="dialog"
        aria-modal="true"
        data-testid="confirm-delete-pix-modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '480px', width: '90%' }}
      >
        {/* Cabeçalho */}
        <div className="webhooks-modal-header" style={{ borderBottom: '1px solid #fee2e2' }}>
          <div className="webhooks-modal-title" style={{ gap: '10px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                backgroundColor: '#fef2f2',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Trash2 size={20} color="#dc2626" />
            </div>
            <div>
              <h3 style={{ color: '#991b1b', margin: 0, fontSize: '16px' }}>
                {isBulk ? 'Excluir Pedidos Pix em Massa' : 'Excluir Pedido Pix'}
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#64748b' }}>
                Ação destrutiva e permanente
              </p>
            </div>
          </div>
          <button
            type="button"
            className="webhooks-close-btn"
            onClick={onCancel}
            disabled={loading}
            data-testid="btn-cancel-delete-pix-x"
          >
            <X size={18} />
          </button>
        </div>

        {/* Corpo do Modal */}
        <div style={{ padding: '20px' }}>
          <div
            style={{
              padding: '14px',
              borderRadius: '8px',
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              display: 'flex',
              gap: '12px',
              alignItems: 'flex-start',
              marginBottom: '16px',
            }}
          >
            <AlertTriangle size={20} color="#dc2626" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div style={{ fontSize: '13px', color: '#991b1b' }}>
              {isBulk ? (
                <>
                  Você está prestes a excluir permanentemente{' '}
                  <strong>{selectedCount} pedidos Pix selecionados</strong>.
                  <br />
                  Estes registros e cobranças serão removidos definitivamente.
                </>
              ) : (
                <>
                  Você está prestes a excluir permanentemente o pedido Pix{' '}
                  <strong>#{order?.order_code || order?.order_id}</strong>
                  {order?.customer_name && (
                    <span>
                      {' '}do cliente <strong>{order.customer_name}</strong>
                    </span>
                  )}
                  {order?.amount_brl !== undefined && (
                    <span>
                      {' '}(R$ {Number(order.amount_brl || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })})
                    </span>
                  )}
                  .
                </>
              )}
            </div>
          </div>

          <p style={{ fontSize: '13px', color: '#475569', margin: '0 0 20px 0', lineHeight: 1.5 }}>
            {isBulk
              ? 'Tem certeza de que deseja prosseguir com a exclusão em lote? Os registros não poderão ser recuperados.'
              : 'Deseja realmente excluir este pedido Pix pendente? Esta operação não pode ser desfeita.'}
          </p>

          {/* Rodapé com Ações */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: '10px',
            }}
          >
            <button
              type="button"
              className="action-btn-secondary"
              onClick={onCancel}
              disabled={loading}
              data-testid="btn-cancel-delete-pix"
              style={{ padding: '8px 16px', fontSize: '13px' }}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="action-btn-danger"
              onClick={onConfirm}
              disabled={loading}
              data-testid="btn-confirm-delete-pix"
              style={{
                width: 'auto',
                height: 'auto',
                padding: '8px 18px',
                fontSize: '13px',
                fontWeight: 600,
                backgroundColor: '#dc2626',
                color: '#ffffff',
                border: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="spin-icon" />
                  <span>Excluindo...</span>
                </>
              ) : (
                <>
                  <Trash2 size={16} />
                  <span>{isBulk ? `Excluir ${selectedCount} Pedidos` : 'Sim, Excluir Pedido'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
