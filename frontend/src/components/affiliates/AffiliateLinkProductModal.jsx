import React, { useState, useEffect, useMemo } from 'react';
import { X, Loader2, Link2, Percent, Tag } from 'lucide-react';

export default function AffiliateLinkProductModal({
  isOpen,
  onClose,
  onSubmit,
  affiliate,
  products = [],
  loading = false,
}) {
  const availableProducts = useMemo(() => {
    const linkedIds = new Set((affiliate?.product_links || []).map((l) => String(l.product_id)));
    return products.filter((p) => !linkedIds.has(String(p.id)));
  }, [affiliate, products]);

  const [productId, setProductId] = useState('');
  const [commissionPercent, setCommissionPercent] = useState('');
  const [customRefCode, setCustomRefCode] = useState('');

  useEffect(() => {
    if (isOpen) {
      setProductId(availableProducts[0]?.id ? String(availableProducts[0].id) : '');
      setCommissionPercent('');
      setCustomRefCode('');
    }
  }, [isOpen, affiliate?.id, availableProducts]);

  if (!isOpen || !affiliate) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      product_id: parseInt(productId, 10),
      commission_percent: commissionPercent !== '' ? parseFloat(commissionPercent) : null,
      custom_ref_code: customRefCode.trim() || null,
    });
  };

  return (
    <div className="affiliate-modal-overlay" data-testid="link-product-modal">
      <div className="affiliate-modal-card">
        <div className="affiliate-modal-header">
          <h3>Vincular Produto a {affiliate.name}</h3>
          <button
            type="button"
            className="btn-icon-subtle"
            onClick={onClose}
            aria-label="Fechar modal"
            disabled={loading}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="affiliate-modal-body">
            <div className="affiliate-form-group">
              <label>Selecione o Produto *</label>
              <select
                required
                className="affiliate-form-select"
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                disabled={availableProducts.length === 0}
                data-testid="select-link-product"
              >
                <option value="">
                  {availableProducts.length === 0
                    ? 'Todos os produtos já estão vinculados a este afiliado'
                    : 'Selecione um produto...'}
                </option>
                {availableProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (R$ {Number(p.price_brl || 0).toFixed(2)})
                  </option>
                ))}
              </select>
            </div>

            <div className="affiliate-form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <label style={{ margin: 0, fontWeight: 600 }}>
                  Comissão Específica (%) - Opcional
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: '#0284c7' }}>
                    {commissionPercent !== '' ? `${commissionPercent}%` : `${affiliate.default_commission_percent}% (Padrão)`}
                  </span>
                  {commissionPercent !== '' && (
                    <button
                      type="button"
                      onClick={() => setCommissionPercent('')}
                      style={{
                        fontSize: '11px',
                        color: '#64748b',
                        textDecoration: 'underline',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: 0,
                      }}
                      title="Restaurar comissão padrão do parceiro"
                    >
                      Restaurar padrão
                    </button>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginTop: '6px' }}>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="0.5"
                  className="affiliate-range-slider"
                  value={commissionPercent !== '' ? commissionPercent : (affiliate.default_commission_percent ?? 20)}
                  onChange={(e) => setCommissionPercent(e.target.value)}
                  data-testid="slider-affiliate-specific-commission"
                  style={{
                    flex: 1,
                    height: '6px',
                    cursor: 'pointer',
                    accentColor: '#0284c7',
                  }}
                />
                <div style={{ position: 'relative', width: '85px' }}>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="100"
                    className="affiliate-form-input"
                    placeholder={`${affiliate.default_commission_percent}`}
                    value={commissionPercent}
                    onChange={(e) => setCommissionPercent(e.target.value)}
                    data-testid="input-affiliate-specific-commission"
                    style={{ width: '100%', textAlign: 'center', paddingRight: '20px' }}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      right: '8px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      fontSize: '12px',
                      color: '#94a3b8',
                      pointerEvents: 'none',
                    }}
                  >
                    %
                  </span>
                </div>
              </div>

              <span style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px', display: 'block' }}>
                {commissionPercent === ''
                  ? `Deixe em branco para herdar os ${affiliate.default_commission_percent}% padrão do parceiro.`
                  : `Taxa exclusiva configurada para este produto (${commissionPercent}%).`}
              </span>
            </div>

            <div className="affiliate-form-group">
              <label>Código Customizado para este Produto (Opcional)</label>
              <input
                type="text"
                className="affiliate-form-input"
                placeholder={`Padrão: ${affiliate.affiliate_code}`}
                value={customRefCode}
                onChange={(e) =>
                  setCustomRefCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))
                }
              />
              <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                Gera link com parâmetro ?ref={customRefCode || affiliate.affiliate_code}
              </span>
            </div>
          </div>

          <div className="affiliate-modal-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={loading}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn-primary-affiliate"
              disabled={loading || !productId}
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={16} />
                  Vinculando...
                </>
              ) : (
                <>
                  <Link2 size={16} />
                  Vincular Produto
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
