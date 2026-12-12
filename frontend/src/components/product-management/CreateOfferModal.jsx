import React, { useState, useEffect } from 'react';
import { Tag, X, Check, DollarSign, Layers, Calendar, Sparkles, Loader2 } from 'lucide-react';

export default function CreateOfferModal({
  isOpen,
  product,
  loading = false,
  onClose,
  onCreateOffer,
}) {
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    price_brl: '',
    price_usd: '',
    pricing_type: 'one_time',
    billing_cycle: 'monthly',
    is_default: false,
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFormData({
        name: '',
        slug: '',
        price_brl: '',
        price_usd: '',
        pricing_type: 'one_time',
        billing_cycle: 'monthly',
        is_default: false,
      });
      setErrors({});
      setIsSubmitting(false);
    }
  }, [isOpen, product]);

  if (!isOpen || !product) return null;

  const handleNameChange = (val) => {
    setFormData((prev) => {
      const autoSlug = val
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
      return {
        ...prev,
        name: val,
        slug: autoSlug ? `${product.slug}-${autoSlug}` : '',
      };
    });
    if (errors.name) {
      setErrors((prev) => ({ ...prev, name: null }));
    }
  };

  const handleSlugChange = (val) => {
    const cleaned = val
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9_-]+/g, '-');
    setFormData((prev) => ({ ...prev, slug: cleaned }));
    if (errors.slug) {
      setErrors((prev) => ({ ...prev, slug: null }));
    }
  };

  const validate = () => {
    const errs = {};
    if (!formData.name.trim()) errs.name = 'Nome da oferta é obrigatório.';
    if (!formData.slug.trim()) errs.slug = 'Slug de checkout é obrigatório.';
    if (formData.price_brl === '' || Number(formData.price_brl) < 0 || isNaN(Number(formData.price_brl))) {
      errs.price_brl = 'Informe um preço válido em Reais (BRL).';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      setIsSubmitting(true);
      await onCreateOffer(product.id, {
        name: formData.name.trim(),
        slug: formData.slug.trim(),
        price_brl: parseFloat(formData.price_brl),
        price_usd: formData.price_usd !== '' && !isNaN(Number(formData.price_usd)) ? parseFloat(formData.price_usd) : null,
        pricing_type: formData.pricing_type,
        billing_cycle: formData.pricing_type === 'recurring' ? formData.billing_cycle : 'monthly',
        is_default: formData.is_default,
        is_active: true,
      });
      onClose();
    } catch {
      // Erro é tratado e exibido via toast no hook pai
    } finally {
      setIsSubmitting(false);
    }
  };

  const isBusy = loading || isSubmitting;

  const inputStyle = (hasError) => ({
    width: '100%',
    padding: '10px 14px',
    borderRadius: '8px',
    border: hasError ? '1px solid #ef4444' : '1px solid #cbd5e1',
    fontSize: '14px',
    color: '#0f172a',
    outline: 'none',
  });

  return (
    <div
      className="modal-backdrop-custom modal-overlay"
      data-testid="create-offer-modal-backdrop"
      style={{
        position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.7)',
        backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center',
        justifyContent: 'center', zIndex: 10001,
      }}
    >
      <div
        className="product-modal-dialog"
        data-testid="create-offer-modal"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '560px', width: '92%', backgroundColor: '#ffffff',
          borderRadius: '16px', boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)',
          overflow: 'hidden', display: 'flex', flexDirection: 'column', maxHeight: '90vh',
        }}
      >
        {/* Cabeçalho */}
        <div
          className="product-modal-header"
          style={{
            padding: '20px 24px', borderBottom: '1px solid #f1f5f9',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}
        >
          <div className="product-modal-title-group" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              className="product-modal-icon-badge blue"
              style={{
                width: '42px', height: '42px', borderRadius: '10px',
                backgroundColor: '#eff6ff', color: '#0284c7',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              <Tag size={22} />
            </div>
            <div>
              <h3 className="product-modal-title" style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: '#0f172a' }}>
                Nova Oferta / Preço
              </h3>
              <span className="product-modal-subtitle" style={{ fontSize: '12.5px', color: '#64748b' }}>
                Criando oferta para: <strong>{product.name}</strong>
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            className="product-modal-close-btn"
            title="Fechar"
            data-testid="close-create-offer-modal-btn"
            style={{
              background: 'none', border: 'none', color: '#94a3b8',
              cursor: isBusy ? 'not-allowed' : 'pointer', padding: '6px', borderRadius: '8px',
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Formulário */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          <div style={{ padding: '24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Nome da Oferta */}
            <div className="form-group">
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                Nome da Oferta *
              </label>
              <input
                type="text"
                className="form-control-modern"
                placeholder="Ex: Promoção Especial, Plano Anual, Black Friday..."
                value={formData.name}
                onChange={(e) => handleNameChange(e.target.value)}
                disabled={isBusy}
                data-testid="input-new-offer-name"
                style={inputStyle(errors.name)}
              />
              {errors.name && (
                <span style={{ color: '#ef4444', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                  {errors.name}
                </span>
              )}
            </div>

            {/* Slug Exclusivo */}
            <div className="form-group">
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                Slug de Checkout (/pay/...) *
              </label>
              <div
                className="slug-input-container"
                style={{
                  display: 'flex', alignItems: 'center', backgroundColor: '#f8fafc',
                  border: errors.slug ? '1px solid #ef4444' : '1px solid #cbd5e1',
                  borderRadius: '8px', overflow: 'hidden',
                }}
              >
                <span style={{ padding: '10px 12px', backgroundColor: '#f1f5f9', color: '#64748b', fontSize: '13px', fontWeight: 600, borderRight: '1px solid #cbd5e1' }}>
                  /pay/
                </span>
                <input
                  type="text"
                  className="slug-text-input"
                  placeholder="slug-da-nova-oferta"
                  value={formData.slug}
                  onChange={(e) => handleSlugChange(e.target.value)}
                  disabled={isBusy}
                  data-testid="input-new-offer-slug"
                  style={{
                    flex: 1, border: 'none', padding: '10px 12px',
                    fontSize: '13.5px', color: '#0f172a', outline: 'none', backgroundColor: 'transparent',
                  }}
                />
              </div>
              {errors.slug && (
                <span style={{ color: '#ef4444', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                  {errors.slug}
                </span>
              )}
            </div>

            {/* Grid de Preços BRL e USD */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div className="form-group">
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                  Preço em Reais (BRL) *
                </label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <span style={{ position: 'absolute', left: '12px', color: '#64748b', fontSize: '13px', fontWeight: 600 }}>R$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="form-control-modern"
                    placeholder="47,00"
                    value={formData.price_brl}
                    onChange={(e) => {
                      setFormData((p) => ({ ...p, price_brl: e.target.value }));
                      if (errors.price_brl) setErrors((prev) => ({ ...prev, price_brl: null }));
                    }}
                    disabled={isBusy}
                    data-testid="input-new-offer-price-brl"
                    style={{ ...inputStyle(errors.price_brl), paddingLeft: '38px' }}
                  />
                </div>
                {errors.price_brl && (
                  <span style={{ color: '#ef4444', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                    {errors.price_brl}
                  </span>
                )}
              </div>

              <div className="form-group">
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                  Preço em Dólar / USDC
                </label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <span style={{ position: 'absolute', left: '12px', color: '#64748b', fontSize: '13px', fontWeight: 600 }}>$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="form-control-modern"
                    placeholder="10.00 (opcional)"
                    value={formData.price_usd}
                    onChange={(e) => setFormData((p) => ({ ...p, price_usd: e.target.value }))}
                    disabled={isBusy}
                    data-testid="input-new-offer-price-usd"
                    style={{ ...inputStyle(false), paddingLeft: '30px' }}
                  />
                </div>
              </div>
            </div>

            {/* Tipo de Cobrança e Ciclo */}
            <div style={{ display: 'grid', gridTemplateColumns: formData.pricing_type === 'recurring' ? '1fr 1fr' : '1fr', gap: '14px' }}>
              <div className="form-group">
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                  Tipo de Cobrança
                </label>
                <select
                  className="form-control-modern"
                  value={formData.pricing_type}
                  onChange={(e) => setFormData((p) => ({ ...p, pricing_type: e.target.value }))}
                  disabled={isBusy}
                  data-testid="select-offer-pricing-type"
                  style={{ ...inputStyle(false), backgroundColor: '#ffffff', fontSize: '13.5px' }}
                >
                  <option value="one_time">Cobrança Única (Pagamento Único)</option>
                  <option value="recurring">Assinatura Recorrente</option>
                </select>
              </div>

              {formData.pricing_type === 'recurring' && (
                <div className="form-group">
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                    Ciclo de Faturamento
                  </label>
                  <select
                    className="form-control-modern"
                    value={formData.billing_cycle}
                    onChange={(e) => setFormData((p) => ({ ...p, billing_cycle: e.target.value }))}
                    disabled={isBusy}
                    data-testid="select-offer-billing-cycle"
                    style={{ ...inputStyle(false), backgroundColor: '#ffffff', fontSize: '13.5px' }}
                  >
                    <option value="monthly">Mensal (a cada 30 dias)</option>
                    <option value="quarterly">Trimestral (a cada 90 dias)</option>
                    <option value="semiannual">Semestral (a cada 180 dias)</option>
                    <option value="annual">Anual (a cada 365 dias)</option>
                  </select>
                </div>
              )}
            </div>

            {/* Checkbox Oferta Padrão */}
            <div
              style={{
                display: 'flex', alignItems: 'center', gap: '10px',
                padding: '12px 16px', backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0', borderRadius: '10px', marginTop: '4px',
              }}
            >
              <input
                type="checkbox"
                id="check-new-offer-default"
                checked={formData.is_default}
                onChange={(e) => setFormData((p) => ({ ...p, is_default: e.target.checked }))}
                disabled={isBusy}
                data-testid="check-new-offer-default"
                style={{ width: '16px', height: '16px', accentColor: '#0284c7', cursor: 'pointer' }}
              />
              <label htmlFor="check-new-offer-default" style={{ fontSize: '13px', color: '#334155', cursor: 'pointer', margin: 0, fontWeight: 500 }}>
                Tornar esta a <strong>oferta padrão principal</strong> do produto
              </label>
            </div>
          </div>

          {/* Rodapé de Ações */}
          <div
            style={{
              padding: '16px 24px', borderTop: '1px solid #f1f5f9',
              backgroundColor: '#f8fafc', display: 'flex',
              alignItems: 'center', justifyContent: 'flex-end', gap: '10px',
            }}
          >
            <button
              type="button"
              className="secondary-action-btn"
              onClick={onClose}
              disabled={isBusy}
              data-testid="cancel-create-offer-btn"
              style={{
                padding: '9px 18px', fontSize: '13.5px', fontWeight: 600,
                color: '#475569', backgroundColor: '#ffffff',
                border: '1px solid #cbd5e1', borderRadius: '8px',
                cursor: isBusy ? 'not-allowed' : 'pointer',
              }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="primary-action-btn"
              disabled={isBusy}
              data-testid="submit-new-offer-btn"
              style={{
                padding: '9px 20px', fontSize: '13.5px', fontWeight: 600,
                color: '#ffffff', backgroundColor: '#0284c7', border: 'none',
                borderRadius: '8px', cursor: isBusy ? 'not-allowed' : 'pointer',
                display: 'inline-flex', alignItems: 'center', gap: '8px',
              }}
            >
              {isBusy ? (
                <>
                  <Loader2 size={16} className="spinning-icon" />
                  <span>Salvando Oferta...</span>
                </>
              ) : (
                <>
                  <Check size={16} />
                  <span>Criar Oferta</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
