import React, { useState } from 'react';
import { MessageCircle, Copy, Check, QrCode, Search, RefreshCw, Clock, X, Trash2 } from 'lucide-react';
import ConfirmDeletePixOrderModal from './ConfirmDeletePixOrderModal';
import QrCodePixModal from './QrCodePixModal';
import PaginationBar from '../common/PaginationBar';

export default function PendingPixTab({
  orders = [],
  totalOrders = 0,
  currentPage = 1,
  pageSize = 20,
  onPageChange,
  loading = false,
  onReload,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  onDeletePixOrder,
  onBulkDeletePixOrders,
}) {
  const [copiedOrderId, setCopiedOrderId] = useState(null);
  const [selectedQrOrder, setSelectedQrOrder] = useState(null);
  const [selectedOrderIds, setSelectedOrderIds] = useState([]);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [orderToDelete, setOrderToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const allOnPageSelected = orders.length > 0 && orders.every((o) => selectedOrderIds.includes(o.order_id));

  const handleToggleSelectAll = () => {
    if (allOnPageSelected) {
      setSelectedOrderIds((prev) => prev.filter((id) => !orders.some((o) => o.order_id === id)));
    } else {
      const pageIds = orders.map((o) => o.order_id);
      setSelectedOrderIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleToggleSelectOrder = (id) => {
    setSelectedOrderIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleOpenSingleDelete = (order) => {
    setOrderToDelete(order);
    setDeleteModalOpen(true);
  };

  const handleOpenBulkDelete = () => {
    setOrderToDelete(null);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    try {
      setIsDeleting(true);
      if (orderToDelete) {
        if (onDeletePixOrder) await onDeletePixOrder(orderToDelete.order_id);
        setSelectedOrderIds((prev) => prev.filter((id) => id !== orderToDelete.order_id));
      } else {
        if (onBulkDeletePixOrders) await onBulkDeletePixOrders(selectedOrderIds);
        setSelectedOrderIds([]);
      }
      setDeleteModalOpen(false);
    } finally {
      setIsDeleting(false);
      setOrderToDelete(null);
    }
  };

  const handleCopyPix = (order) => {
    if (!order.qr_code_text) return;
    navigator.clipboard.writeText(order.qr_code_text);
    setCopiedOrderId(order.order_id);
    setTimeout(() => setCopiedOrderId(null), 3000);
  };

  const handleOpenWhatsAppPix = (order) => {
    const rawPhone = (order.customer_phone || '').replace(/\D/g, '');
    const ddi = (order.customer_phone_ddi || '55').replace(/\D/g, '');
    const phoneFull = rawPhone.startsWith(ddi) ? rawPhone : `${ddi}${rawPhone}`;

    const formattedAmount = Number(order.amount_brl || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 });
    const pixCode = order.qr_code_text || '(Código Pix indisponível)';

    const text = `Olá ${order.customer_name}! Vi que você gerou o Pix para o produto *${order.product_name}* no valor de R$ ${formattedAmount}, mas ainda não identificamos a confirmação.

Segue o código Pix Copia e Cola para facilitar o seu pagamento:
${pixCode}

Assim que for pago, o seu acesso é liberado imediatamente. Qualquer dúvida é só me chamar!`;

    const waUrl = `https://wa.me/${phoneFull}?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="recovery-tab-content" data-testid="pending-pix-tab">
      {/* Barra de Filtros */}
      <div className="recovery-filters-bar">
        <div className="recovery-search-box">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            placeholder="Buscar por código, nome, e-mail ou WhatsApp..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="recovery-search-input"
            data-testid="search-pix-input"
          />
        </div>

        <div className="recovery-status-filters">
          {[
            { id: 'pending', label: 'Aguardando Pagamento' },
            { id: 'paid', label: 'Pagos' },
            { id: 'all', label: 'Todos os Pix' },
          ].map((st) => (
            <button
              key={st.id}
              className={`recovery-filter-btn ${statusFilter === st.id ? 'active' : ''}`}
              onClick={() => onStatusFilterChange(st.id)}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Barra Contextual de Ações em Massa */}
      {selectedOrderIds.length > 0 && (
        <div className="recovery-bulk-actions-bar" data-testid="recovery-bulk-actions-pix-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontWeight: 600 }}>
              {selectedOrderIds.length} {selectedOrderIds.length === 1 ? 'pedido Pix selecionado' : 'pedidos Pix selecionados'}
            </span>
            <button
              type="button"
              onClick={() => setSelectedOrderIds([])}
              data-testid="btn-clear-selection-pix"
              style={{
                background: 'none',
                border: 'none',
                color: '#0284c7',
                cursor: 'pointer',
                fontSize: '12.5px',
                textDecoration: 'underline',
                padding: '0 4px',
              }}
            >
              Desmarcar todos
            </button>
          </div>

          <button
            type="button"
            onClick={handleOpenBulkDelete}
            data-testid="btn-bulk-delete-pix"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              backgroundColor: '#dc2626',
              color: '#ffffff',
              border: 'none',
              borderRadius: '6px',
              fontWeight: 600,
              fontSize: '12.5px',
              cursor: 'pointer',
            }}
          >
            <Trash2 size={14} />
            <span>Excluir selecionados ({selectedOrderIds.length})</span>
          </button>
        </div>
      )}

      {/* Tabela de Pedidos Pix */}
      <div className="recovery-table-card">
        {loading && orders.length === 0 ? (
          <div className="recovery-loading-state">
            <RefreshCw size={24} className="spin-icon" />
            <p>Carregando pedidos Pix...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="recovery-empty-state">
            <p>Nenhum pedido Pix encontrado para os filtros selecionados.</p>
          </div>
        ) : (
          <div className="recovery-table-responsive" style={{ opacity: loading ? 0.75 : 1, transition: 'opacity 0.2s' }}>
            <table className="recovery-table" data-testid="pending-pix-table">
              <thead>
                <tr>
                  <th style={{ width: '40px', textAlign: 'center' }}>
                    <input
                      type="checkbox"
                      checked={allOnPageSelected}
                      onChange={handleToggleSelectAll}
                      data-testid="select-all-pix-checkbox"
                      title="Selecionar todos os pedidos Pix da página"
                      style={{ cursor: 'pointer', width: '15px', height: '15px' }}
                    />
                  </th>
                  <th>Código / Data</th>
                  <th>Cliente</th>
                  <th>Produto</th>
                  <th>Valor</th>
                  <th>Status</th>
                  <th>Chave Pix Copia e Cola</th>
                  <th className="col-actions" style={{ textAlign: 'right' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => {
                  const isSelected = selectedOrderIds.includes(order.order_id);
                  return (
                    <tr
                      key={order.order_id}
                      className={`pix-row ${order.status}`}
                      data-testid={`pix-row-${order.order_id}`}
                      style={{ backgroundColor: isSelected ? '#f8fafc' : undefined }}
                    >
                      <td style={{ textAlign: 'center' }}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectOrder(order.order_id)}
                          data-testid={`select-pix-checkbox-${order.order_id}`}
                          style={{ cursor: 'pointer', width: '15px', height: '15px' }}
                        />
                      </td>

                      {/* Código do Pedido */}
                      <td>
                        <div className="order-code-col">
                          <span className="order-code-badge">{order.order_code}</span>
                          <div className="order-date-text">
                            <Clock size={12} />
                            <span>{new Date(order.created_at).toLocaleString('pt-BR')}</span>
                          </div>
                        </div>
                      </td>

                      {/* Cliente */}
                      <td>
                        <div className="lead-info-col">
                          <span className="lead-name">{order.customer_name}</span>
                          <span className="lead-email">{order.customer_email}</span>
                          <span className="lead-phone">{order.customer_phone_formatted || order.customer_phone}</span>
                        </div>
                      </td>

                      {/* Produto */}
                      <td>
                        <div className="product-info-col">
                          <span className="product-name">{order.product_name}</span>
                          {order.offer_name && <span className="offer-badge">{order.offer_name}</span>}
                        </div>
                      </td>

                      {/* Valor */}
                      <td>
                        <span className="amount-cell highlighted">
                          R$ {Number(order.amount_brl || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                      </td>

                      {/* Status */}
                      <td>
                        <span className={`status-pill ${order.status}`}>
                          {order.status === 'pending' && 'Aguardando'}
                          {order.status === 'waiting_payment' && 'Aguardando'}
                          {order.status === 'paid' && 'Pago'}
                          {order.status === 'expired' && 'Expirado'}
                        </span>
                      </td>

                      {/* Chave Pix Copia e Cola */}
                      <td>
                        {order.qr_code_text ? (
                          <div className="pix-copy-cell">
                            <input
                              type="text"
                              readOnly
                              value={order.qr_code_text}
                              className="pix-snippet-input"
                              title={order.qr_code_text}
                            />
                            <button
                              type="button"
                              className="pix-inline-copy-btn"
                              onClick={() => handleCopyPix(order)}
                              title="Copiar Chave Copia e Cola"
                              data-testid={`btn-copy-pix-${order.order_id}`}
                            >
                              {copiedOrderId === order.order_id ? <Check size={14} className="text-success" /> : <Copy size={14} />}
                            </button>
                          </div>
                        ) : (
                          <span className="text-muted text-xs">Indisponível</span>
                        )}
                      </td>

                      {/* Ações */}
                      <td className="col-actions" style={{ textAlign: 'right' }}>
                        <div className="action-buttons-group">
                          {/* Chamar no WhatsApp */}
                          <button
                            type="button"
                            className="action-btn-whatsapp"
                            title="Enviar WhatsApp de recuperação com o código Pix pronto"
                            onClick={() => handleOpenWhatsAppPix(order)}
                            data-testid={`btn-wa-pix-${order.order_id}`}
                          >
                            <MessageCircle size={14} /> Chamar no WhatsApp
                          </button>

                          {/* Visualizar QR Code */}
                          {(order.qr_code_base64 || order.qr_code_text) && (
                            <button
                              type="button"
                              className="action-btn-icon"
                              title="Visualizar QR Code Pix"
                              onClick={() => setSelectedQrOrder(order)}
                              data-testid={`btn-view-qr-${order.order_id}`}
                            >
                              <QrCode size={14} />
                            </button>
                          )}

                          {/* Botão Excluir Pedido Pix */}
                          <button
                            type="button"
                            className="action-btn-danger"
                            title="Excluir Pedido Pix"
                            onClick={() => handleOpenSingleDelete(order)}
                            data-testid={`btn-delete-pix-${order.order_id}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <PaginationBar
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={totalOrders || orders.length}
          onPageChange={onPageChange || (() => {})}
          itemLabel="pedidos Pix"
          testId="pix-pagination-bar"
        />
      </div>

      {/* Modal Visualização de QR Code */}
      <QrCodePixModal
        order={selectedQrOrder}
        isCopied={Boolean(selectedQrOrder && copiedOrderId === selectedQrOrder.order_id)}
        onCopyPix={handleCopyPix}
        onClose={() => setSelectedQrOrder(null)}
      />

      {/* Modal Confirmação de Exclusão de Pedido Pix */}
      <ConfirmDeletePixOrderModal
        isOpen={deleteModalOpen}
        order={orderToDelete}
        selectedCount={selectedOrderIds.length}
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setDeleteModalOpen(false);
          setOrderToDelete(null);
        }}
      />
    </div>
  );
}
