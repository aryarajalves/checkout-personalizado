import React, { useState, useEffect, useCallback } from 'react';
import {
  FileText, Settings, Search, RefreshCw, CheckCircle2, Clock, AlertTriangle,
  XCircle, Download, ExternalLink, Zap, AlertCircle, Loader2, Calendar, ShieldCheck
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { fetchInvoices, manuallyIssueInvoice, cancelInvoice, processScheduledInvoices } from './fiscalApi';
import FiscalSettingsModal from './FiscalSettingsModal';
import ConfirmIssueInvoiceModal from './ConfirmIssueInvoiceModal';
import '../../styles/fiscal.css';

export default function FiscalManagement() {
  const toastContext = useToast();
  const addToast = toastContext?.addToast || (() => {});

  const [invoices, setInvoices] = useState([]);
  const [kpis, setKpis] = useState({
    total_issued: 0, total_issued_amount_brl: 0,
    total_scheduled: 0, total_scheduled_amount_brl: 0,
    total_canceled: 0, total_canceled_amount_brl: 0,
    total_error: 0
  });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isProcessingBatch, setIsProcessingBatch] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  // Popup de confirmação de cancelamento (conforme protocolo UX)
  const [cancelModalInvoice, setCancelModalInvoice] = useState(null);
  const [canceling, setCanceling] = useState(false);

  // Popup de confirmação de emissão imediata (conforme protocolo UX)
  const [issueModalInvoice, setIssueModalInvoice] = useState(null);

  const loadInvoices = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const data = await fetchInvoices({
        status: statusFilter,
        search: searchTerm,
        page,
        pageSize: 15
      });
      setInvoices(data.items || []);
      setTotalPages(data.total_pages || 1);
      setTotalCount(data.total || 0);
      if (data.kpis) setKpis(data.kpis);
    } catch (err) {
      addToast(err.message || 'Erro ao carregar notas fiscais.', 'error');
    } finally {
      if (!isSilent) setLoading(false);
    }
  }, [statusFilter, searchTerm, page, addToast]);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  const handleProcessScheduledBatch = async () => {
    setIsProcessingBatch(true);
    try {
      const res = await processScheduledInvoices();
      addToast(res.message || 'Notas agendadas processadas com sucesso!', 'success');
      loadInvoices(true);
    } catch (err) {
      addToast(err.message || 'Erro ao processar lote de notas fiscais.', 'error');
    } finally {
      setIsProcessingBatch(false);
    }
  };

  const handleIssueNow = async (invoiceId) => {
    setActionLoadingId(invoiceId);
    try {
      const res = await manuallyIssueInvoice(invoiceId);
      addToast(res.message || 'NFS-e emitida com sucesso no eNotas!', 'success');
      loadInvoices(true);
    } catch (err) {
      addToast(err.message || 'Erro ao emitir nota fiscal imediatamente.', 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleConfirmIssueNow = async (invoice) => {
    if (!invoice) return;
    await handleIssueNow(invoice.id);
    setIssueModalInvoice(null);
  };

  const handleConfirmCancel = async () => {
    if (!cancelModalInvoice) return;
    setCanceling(true);
    try {
      await cancelInvoice(cancelModalInvoice.id);
      addToast('Nota fiscal cancelada com sucesso!', 'success');
      setCancelModalInvoice(null);
      loadInvoices(true);
    } catch (err) {
      addToast(err.message || 'Erro ao cancelar nota fiscal.', 'error');
    } finally {
      setCanceling(false);
    }
  };

  const formatDate = (isoStr) => {
    if (!isoStr) return '—';
    try {
      const dt = new Date(isoStr);
      return dt.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch {
      return isoStr;
    }
  };

  const formatCurrency = (val) => {
    return Number(val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  return (
    <div className="fiscal-container" data-testid="fiscal-management-page">
      {/* Topo / Header */}
      <div className="fiscal-header">
        <div className="fiscal-title-group">
          <h2>
            <FileText size={24} color="#0284c7" />
            <span>Notas Fiscais (eNotas Gateway)</span>
          </h2>
          <p>Automação e acompanhamento de emissão de NFS-e com agendamento pós-garantia</p>
        </div>

        <div className="fiscal-header-actions">
          <button
            type="button"
            className="fiscal-action-btn issue-now"
            onClick={handleProcessScheduledBatch}
            disabled={isProcessingBatch}
            data-testid="btn-process-scheduled"
            style={{ padding: '9px 14px', fontSize: '13px' }}
          >
            {isProcessingBatch ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
            <span>Processar Agendadas Agora</span>
          </button>

          <button
            type="button"
            className="fiscal-action-btn view-pdf"
            onClick={() => setIsSettingsOpen(true)}
            data-testid="btn-open-fiscal-settings"
            style={{ padding: '9px 14px', fontSize: '13px' }}
          >
            <Settings size={16} />
            <span>Configurações eNotas</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="fiscal-kpis-grid">
        <div className="fiscal-kpi-card" data-testid="kpi-issued">
          <div className="fiscal-kpi-icon-box issued">
            <CheckCircle2 size={22} />
          </div>
          <div className="fiscal-kpi-info">
            <span className="fiscal-kpi-label">NFS-e Emitidas</span>
            <span className="fiscal-kpi-value">{kpis.total_issued}</span>
            <span className="fiscal-kpi-sub">{formatCurrency(kpis.total_issued_amount_brl)} faturados</span>
          </div>
        </div>

        <div className="fiscal-kpi-card" data-testid="kpi-scheduled">
          <div className="fiscal-kpi-icon-box scheduled">
            <Clock size={22} />
          </div>
          <div className="fiscal-kpi-info">
            <span className="fiscal-kpi-label">Agendadas (Pós-Garantia)</span>
            <span className="fiscal-kpi-value">{kpis.total_scheduled}</span>
            <span className="fiscal-kpi-sub">{formatCurrency(kpis.total_scheduled_amount_brl)} em garantia</span>
          </div>
        </div>

        <div className="fiscal-kpi-card" data-testid="kpi-canceled">
          <div className="fiscal-kpi-icon-box canceled">
            <XCircle size={22} />
          </div>
          <div className="fiscal-kpi-info">
            <span className="fiscal-kpi-label">Canceladas (Estornos)</span>
            <span className="fiscal-kpi-value">{kpis.total_canceled}</span>
            <span className="fiscal-kpi-sub">{formatCurrency(kpis.total_canceled_amount_brl)} sem imposto</span>
          </div>
        </div>

        <div className="fiscal-kpi-card" data-testid="kpi-errors">
          <div className="fiscal-kpi-icon-box" style={{ background: 'rgba(239, 68, 68, 0.12)', border: '1px solid #ef4444', color: '#dc2626' }}>
            <AlertTriangle size={22} />
          </div>
          <div className="fiscal-kpi-info">
            <span className="fiscal-kpi-label">Falhas / Erros</span>
            <span className="fiscal-kpi-value">{kpis.total_error}</span>
            <span className="fiscal-kpi-sub">exigem atenção</span>
          </div>
        </div>
      </div>

      {/* Controles de Busca e Filtros */}
      <div className="fiscal-controls-bar">
        <div className="fiscal-search-box">
          <Search size={16} className="fiscal-search-icon" />
          <input
            type="text"
            placeholder="Buscar por comprador, CPF/CNPJ, e-mail ou código do pedido..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
            data-testid="input-search-fiscal"
          />
        </div>

        <div className="fiscal-filter-tabs" role="tablist">
          <button
            type="button"
            className={`fiscal-filter-tab ${statusFilter === '' ? 'active' : ''}`}
            onClick={() => { setStatusFilter(''); setPage(1); }}
          >
            Todas ({totalCount})
          </button>
          <button
            type="button"
            className={`fiscal-filter-tab ${statusFilter === 'scheduled' ? 'active' : ''}`}
            onClick={() => { setStatusFilter('scheduled'); setPage(1); }}
          >
            ⏳ Agendadas
          </button>
          <button
            type="button"
            className={`fiscal-filter-tab ${statusFilter === 'issued' ? 'active' : ''}`}
            onClick={() => { setStatusFilter('issued'); setPage(1); }}
          >
            📄 Emitidas
          </button>
          <button
            type="button"
            className={`fiscal-filter-tab ${statusFilter === 'canceled' ? 'active' : ''}`}
            onClick={() => { setStatusFilter('canceled'); setPage(1); }}
          >
            ❌ Canceladas
          </button>
        </div>
      </div>

      {/* Tabela de Notas Fiscais */}
      <div className="fiscal-table-wrapper">
        {loading ? (
          <div style={{ padding: '60px', textAlign: 'center', color: '#64748b' }}>
            <Loader2 size={36} className="animate-spin" style={{ margin: '0 auto 12px auto' }} />
            <p>Carregando notas fiscais...</p>
          </div>
        ) : invoices.length === 0 ? (
          <div style={{ padding: '60px 20px', textAlign: 'center', color: '#64748b' }}>
            <FileText size={48} style={{ opacity: 0.3, margin: '0 auto 12px auto' }} />
            <h4 style={{ color: '#0f172a', margin: '0 0 6px 0', fontWeight: 600 }}>Nenhuma nota fiscal encontrada</h4>
            <p style={{ margin: 0, fontSize: '13px' }}>
              {statusFilter ? 'Nenhuma nota com o status selecionado.' : 'As notas serão geradas ou agendadas automaticamente assim que as vendas forem aprovadas.'}
            </p>
          </div>
        ) : (
          <table className="fiscal-table" data-testid="table-invoices">
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Comprador & Documento</th>
                <th>Valor</th>
                <th>Status da Nota</th>
                <th>Data Prevista / Emissão</th>
                <th style={{ textAlign: 'right' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => {
                const isIssued = inv.status === 'issued';
                const isScheduled = inv.status === 'scheduled';
                const isCanceled = inv.status === 'canceled';
                const isError = inv.status === 'error';

                return (
                  <tr key={inv.id} data-testid={`invoice-row-${inv.id}`}>
                    <td>
                      <div style={{ fontWeight: 600, color: '#0284c7' }}>{inv.order_code || `#${inv.order_id}`}</div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>{inv.product_name || 'Produto Digital'}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500, color: '#0f172a' }}>{inv.buyer_name}</div>
                      <div style={{ fontSize: '11.5px', color: '#64748b' }}>
                        {inv.buyer_document ? `CPF/CNPJ: ${inv.buyer_document}` : inv.buyer_email}
                      </div>
                    </td>
                    <td>
                      <span style={{ fontWeight: 600, color: '#0f172a' }}>{formatCurrency(inv.amount_brl)}</span>
                    </td>
                    <td>
                      {isIssued && (
                        <span className="fiscal-badge issued">
                          <CheckCircle2 size={12} />
                          <span>Emitida {inv.invoice_number ? `(#${inv.invoice_number})` : ''}</span>
                        </span>
                      )}
                      {isScheduled && (
                        <span className="fiscal-badge scheduled">
                          <Clock size={12} />
                          <span>Agendada (Pós-Garantia)</span>
                        </span>
                      )}
                      {isCanceled && (
                        <span className="fiscal-badge canceled">
                          <XCircle size={12} />
                          <span>Cancelada (Estorno)</span>
                        </span>
                      )}
                      {isError && (
                        <span className="fiscal-badge error" title={inv.error_message || 'Erro na prefeitura'}>
                          <AlertTriangle size={12} />
                          <span>Erro de Emissão</span>
                        </span>
                      )}
                    </td>
                    <td>
                      {isIssued ? (
                        <div>
                          <div style={{ color: '#059669', fontWeight: 600, fontSize: '12px' }}>
                            Gerada em:
                          </div>
                          <div style={{ fontSize: '12px', color: '#64748b' }}>{formatDate(inv.issued_at || inv.created_at)}</div>
                        </div>
                      ) : isScheduled ? (
                        <div>
                          <div style={{ color: '#d97706', fontWeight: 600, fontSize: '12px' }}>
                            Prevista para:
                          </div>
                          <div style={{ fontSize: '12px', color: '#64748b' }}>{formatDate(inv.scheduled_for)}</div>
                        </div>
                      ) : (
                        <div>
                          <div style={{ color: '#dc2626', fontWeight: 600, fontSize: '12px' }}>Cancelada em:</div>
                          <div style={{ fontSize: '12px', color: '#64748b' }}>{formatDate(inv.canceled_at)}</div>
                        </div>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                        {isIssued && (
                          <a
                            href={inv.pdf_url?.includes('api.enotas.com.br') ? `/api/v1/fiscal/invoices/${inv.id}/pdf` : (inv.pdf_url || `/api/v1/fiscal/invoices/${inv.id}/pdf`)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="fiscal-action-btn view-pdf"
                            data-testid={`btn-pdf-${inv.id}`}
                            title="Visualizar / Baixar PDF da NFS-e"
                          >
                            <Download size={13} />
                            <span>PDF</span>
                          </a>
                        )}

                        {isScheduled && (
                          <>
                            <button
                              type="button"
                              className="fiscal-action-btn issue-now"
                              onClick={() => setIssueModalInvoice(inv)}
                              disabled={actionLoadingId === inv.id}
                              data-testid={`btn-issue-now-${inv.id}`}
                              title="Emitir agora sem esperar o fim da garantia"
                            >
                              {actionLoadingId === inv.id ? <Loader2 size={13} className="animate-spin" /> : <Zap size={13} />}
                              <span>Emitir Agora</span>
                            </button>

                            <button
                              type="button"
                              className="fiscal-action-btn cancel"
                              onClick={() => setCancelModalInvoice(inv)}
                              data-testid={`btn-cancel-${inv.id}`}
                              title="Cancelar agendamento"
                            >
                              <XCircle size={13} />
                              <span>Cancelar</span>
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal de Configurações eNotas */}
      <FiscalSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSaved={() => loadInvoices(true)}
      />

      {/* Popup de Confirmação de Emissão Imediata */}
      <ConfirmIssueInvoiceModal
        isOpen={Boolean(issueModalInvoice)}
        invoice={issueModalInvoice}
        loading={actionLoadingId === issueModalInvoice?.id}
        onConfirm={handleConfirmIssueNow}
        onCancel={() => setIssueModalInvoice(null)}
      />

      {/* Popup de Confirmação de Cancelamento */}
      {cancelModalInvoice && (
        <div
          className="fiscal-modal-backdrop"
          data-testid="cancel-confirmation-modal"
          style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.75)', backdropFilter: 'blur(4px)',
            zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px'
          }}
        >
          <div style={{
            backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px',
            width: '100%', maxWidth: '440px', padding: '24px', color: '#0f172a',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
          }}>
            <div style={{ textAlign: 'center', marginBottom: '16px' }}>
              <div style={{
                width: '48px', height: '48px', borderRadius: '50%', backgroundColor: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid #ef4444', color: '#ef4444', display: 'flex', alignItems: 'center',
                justifyContent: 'center', margin: '0 auto 12px auto'
              }}>
                <AlertTriangle size={24} />
              </div>
              <h3 style={{ margin: '0 0 6px 0', fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>Confirmar Cancelamento</h3>
              <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>
                Tem certeza que deseja cancelar a emissão da nota fiscal do pedido <strong>{cancelModalInvoice.order_code}</strong>?
              </p>
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button
                type="button"
                onClick={() => setCancelModalInvoice(null)}
                disabled={canceling}
                style={{
                  flex: 1, padding: '10px 14px', backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0', borderRadius: '8px', color: '#475569',
                  fontSize: '13px', fontWeight: 600, cursor: 'pointer'
                }}
              >
                Voltar
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={canceling}
                data-testid="btn-confirm-cancel-invoice"
                style={{
                  flex: 1, padding: '10px 14px', backgroundColor: '#ef4444', border: 'none',
                  borderRadius: '8px', color: '#ffffff', fontSize: '13px', fontWeight: 600,
                  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'
                }}
              >
                {canceling && <Loader2 size={14} className="animate-spin" />}
                <span>Confirmar Cancelamento</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
