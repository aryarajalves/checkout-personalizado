import React, { useState, useEffect } from 'react';
import { Package, X, Check, DollarSign, CreditCard, Sliders } from 'lucide-react';
import {
  ProductGeneralTab,
  ProductPricingTab,
  ProductInstallmentsTab,
  ProductCheckoutPixelsTab,
} from './tabs';
import './tabs/ProductModalTabs.css';

export default function ProductModal({
  isOpen,
  product,
  loading,
  onSave,
  onCancel,
}) {
  const [activeTab, setActiveTab] = useState('general');
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    price_brl: '',
    price_usd: '',
    payment_methods: 'all',
    is_active: true,
    require_cpf: false,
    require_billing_address: false,
    require_shipping_address: false,
    enable_digital_wallets: true,
    meta_pixel_id: '',
    google_ads_id: '',
    google_ads_conversion_label: '',
    tiktok_pixel_id: '',
    thank_you_url: '',
    member_area_url: '',
    pix_discount_percent: '',
    crypto_discount_percent: '',
    max_installments: 12,
    free_installments_count: 1,
    interest_rate_percent: 2.99,
    interest_payer: 'producer',
    enable_asaas_installments: false,
    asaas_max_installments: 12,
    asaas_interest_percent: 0,
    asaas_require_entry_pix: true,
    warranty_days: 7,
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name || '',
        slug: product.slug || '',
        description: product.description || '',
        price_brl: product.price_brl !== undefined ? product.price_brl : '',
        price_usd: product.price_usd !== undefined && product.price_usd !== null ? product.price_usd : '',
        payment_methods: product.payment_methods || 'all',
        is_active: product.is_active !== undefined ? product.is_active : true,
        require_cpf: product.require_cpf !== undefined ? product.require_cpf : false,
        require_billing_address: product.require_billing_address !== undefined ? product.require_billing_address : false,
        require_shipping_address: product.require_shipping_address !== undefined ? product.require_shipping_address : false,
        enable_digital_wallets: product.enable_digital_wallets !== undefined ? product.enable_digital_wallets : true,
        meta_pixel_id: product.meta_pixel_id || '',
        google_ads_id: product.google_ads_id || '',
        google_ads_conversion_label: product.google_ads_conversion_label || '',
        tiktok_pixel_id: product.tiktok_pixel_id || '',
        thank_you_url: product.thank_you_url || '',
        member_area_url: product.member_area_url || '',
        pix_discount_percent: product.pix_discount_percent !== undefined && product.pix_discount_percent !== null ? product.pix_discount_percent : '',
        crypto_discount_percent: product.crypto_discount_percent !== undefined && product.crypto_discount_percent !== null ? product.crypto_discount_percent : '',
        max_installments: product.max_installments !== undefined ? product.max_installments : 12,
        free_installments_count: product.free_installments_count !== undefined ? product.free_installments_count : 1,
        interest_rate_percent: product.interest_rate_percent !== undefined ? product.interest_rate_percent : 2.99,
        interest_payer: product.interest_payer || 'producer',
        enable_asaas_installments: product.enable_asaas_installments !== undefined ? product.enable_asaas_installments : false,
        asaas_max_installments: product.asaas_max_installments !== undefined ? product.asaas_max_installments : 12,
        asaas_free_installments_count: product.asaas_free_installments_count !== undefined ? product.asaas_free_installments_count : 1,
        asaas_interest_percent: product.asaas_interest_percent !== undefined ? product.asaas_interest_percent : 0,
        asaas_interest_payer: product.asaas_interest_payer || 'producer',
        asaas_require_entry_pix: product.asaas_require_entry_pix !== undefined ? product.asaas_require_entry_pix : true,
        warranty_days: product.warranty_days !== undefined && product.warranty_days !== null ? product.warranty_days : 7,
      });
    } else {
      setFormData({
        name: '',
        slug: '',
        description: '',
        price_brl: '',
        price_usd: '',
        payment_methods: 'all',
        is_active: true,
        require_cpf: false,
        require_billing_address: false,
        require_shipping_address: false,
        enable_digital_wallets: true,
        meta_pixel_id: '',
        google_ads_id: '',
        google_ads_conversion_label: '',
        tiktok_pixel_id: '',
        thank_you_url: '',
        member_area_url: '',
        pix_discount_percent: '',
        crypto_discount_percent: '',
        max_installments: 12,
        free_installments_count: 1,
        interest_rate_percent: 2.99,
        interest_payer: 'producer',
        enable_asaas_installments: false,
        asaas_max_installments: 12,
        asaas_free_installments_count: 1,
        asaas_interest_percent: 0,
        asaas_interest_payer: 'producer',
        asaas_require_entry_pix: true,
        warranty_days: 7,
      });
    }
    setActiveTab('general');
    setErrors({});
  }, [product, isOpen]);

  if (!isOpen) return null;

  const handleNameChange = (val) => {
    setFormData((prev) => {
      const updated = { ...prev, name: val };
      if (!product) {
        const autoSlug = val
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '');
        updated.slug = autoSlug;
      }
      return updated;
    });
  };

  const handleSlugChange = (val) => {
    const cleaned = val
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9_-]+/g, '-');
    setFormData((prev) => ({ ...prev, slug: cleaned }));
  };

  const handleDiscountChange = (field, val) => {
    if (val === '') {
      setFormData((prev) => ({ ...prev, [field]: '' }));
      return;
    }
    let num = parseFloat(val);
    if (isNaN(num)) num = 0;
    if (num < 0) num = 0;
    if (num > 100) num = 100;
    setFormData((prev) => ({ ...prev, [field]: num }));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'O nome do produto é obrigatório.';
    if (!formData.slug.trim()) newErrors.slug = 'O slug da URL é obrigatório.';
    if (formData.price_brl === '' || Number(formData.price_brl) < 0) {
      newErrors.price_brl = 'Informe um preço válido em BRL (mínimo R$ 0,00).';
    }
    if (formData.pix_discount_percent !== '' && (Number(formData.pix_discount_percent) < 0 || Number(formData.pix_discount_percent) > 100)) {
      newErrors.pix_discount_percent = 'O desconto Pix deve ser entre 0% e 100%.';
    }
    if (formData.crypto_discount_percent !== '' && (Number(formData.crypto_discount_percent) < 0 || Number(formData.crypto_discount_percent) > 100)) {
      newErrors.crypto_discount_percent = 'O desconto Cripto deve ser entre 0% e 100%.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) {
      if (!formData.name.trim() || !formData.slug.trim()) {
        setActiveTab('general');
      } else if (
        formData.price_brl === '' ||
        Number(formData.price_brl) < 0 ||
        (formData.pix_discount_percent !== '' && (Number(formData.pix_discount_percent) < 0 || Number(formData.pix_discount_percent) > 100)) ||
        (formData.crypto_discount_percent !== '' && (Number(formData.crypto_discount_percent) < 0 || Number(formData.crypto_discount_percent) > 100))
      ) {
        setActiveTab('pricing');
      }
      return;
    }

    const payload = {
      name: formData.name.trim(),
      slug: formData.slug.trim(),
      description: formData.description.trim() || null,
      price_brl: parseFloat(formData.price_brl),
      price_usd: formData.price_usd !== '' ? parseFloat(formData.price_usd) : null,
      payment_methods: formData.payment_methods,
      is_active: formData.is_active,
      require_cpf: formData.require_cpf,
      require_billing_address: formData.require_billing_address,
      require_shipping_address: formData.require_shipping_address,
      enable_digital_wallets: formData.enable_digital_wallets,
      meta_pixel_id: formData.meta_pixel_id ? formData.meta_pixel_id.trim() : null,
      google_ads_id: formData.google_ads_id ? formData.google_ads_id.trim() : null,
      google_ads_conversion_label: formData.google_ads_conversion_label ? formData.google_ads_conversion_label.trim() : null,
      tiktok_pixel_id: formData.tiktok_pixel_id ? formData.tiktok_pixel_id.trim() : null,
      thank_you_url: formData.thank_you_url ? formData.thank_you_url.trim() : null,
      member_area_url: formData.member_area_url ? formData.member_area_url.trim() : null,
      pix_discount_percent: formData.pix_discount_percent !== '' ? parseFloat(formData.pix_discount_percent) : 0.0,
      crypto_discount_percent: formData.crypto_discount_percent !== '' ? parseFloat(formData.crypto_discount_percent) : 0.0,
      max_installments: parseInt(formData.max_installments || 12, 10),
      free_installments_count: parseInt(formData.free_installments_count || 1, 10),
      interest_rate_percent: formData.interest_rate_percent !== '' ? parseFloat(formData.interest_rate_percent) : 2.99,
      interest_payer: formData.interest_payer || 'producer',
      enable_asaas_installments: formData.enable_asaas_installments,
      asaas_max_installments: parseInt(formData.asaas_max_installments || 12, 10),
      asaas_free_installments_count: parseInt(formData.asaas_free_installments_count || 1, 10),
      asaas_interest_percent: formData.asaas_interest_percent !== '' ? parseFloat(formData.asaas_interest_percent) : 0,
      asaas_interest_payer: formData.asaas_interest_payer || 'producer',
      asaas_require_entry_pix: formData.asaas_require_entry_pix,
      warranty_days: parseInt(formData.warranty_days !== undefined && formData.warranty_days !== '' ? formData.warranty_days : 7, 10),
    };

    onSave(payload);
  };

  const hasGeneralErrors = Boolean(errors.name || errors.slug);
  const hasPricingErrors = Boolean(errors.price_brl || errors.pix_discount_percent || errors.crypto_discount_percent);

  return (
    <div
      className="modal-backdrop-custom modal-overlay"
      data-testid="product-modal-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
      }}
    >
      <div
        className="product-modal-dialog"
        data-testid="product-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho do Modal */}
        <div className="product-modal-header">
          <div className="product-modal-title-group">
            <div className="product-modal-icon-badge blue">
              <Package size={22} />
            </div>
            <div>
              <h3 className="product-modal-title">
                {product ? 'Editar Produto' : 'Novo Produto'}
              </h3>
              <span className="product-modal-subtitle">
                Configure a precificação e a identificação pública de checkout
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="product-modal-close-btn"
            title="Fechar modal"
            data-testid="header-close-product-modal-btn"
          >
            <X size={20} />
          </button>
        </div>

        {/* Barra de Navegação por Abas */}
        <div className="product-modal-tabs-nav" data-testid="product-modal-tabs-nav">
          <button
            type="button"
            className={`product-modal-tab-btn ${activeTab === 'general' ? 'active' : ''}`}
            onClick={() => setActiveTab('general')}
            data-testid="tab-product-general"
          >
            <Package size={15} />
            <span>Geral</span>
            {hasGeneralErrors && <span className="tab-error-dot" title="Erros nesta aba" />}
          </button>

          <button
            type="button"
            className={`product-modal-tab-btn ${activeTab === 'pricing' ? 'active' : ''}`}
            onClick={() => setActiveTab('pricing')}
            data-testid="tab-product-pricing"
          >
            <DollarSign size={15} />
            <span>Preço & Pagamento</span>
            {hasPricingErrors && <span className="tab-error-dot" title="Erros nesta aba" />}
          </button>

          <button
            type="button"
            className={`product-modal-tab-btn ${activeTab === 'installments' ? 'active' : ''}`}
            onClick={() => setActiveTab('installments')}
            data-testid="tab-product-installments"
          >
            <CreditCard size={15} />
            <span>Parcelamento</span>
          </button>

          <button
            type="button"
            className={`product-modal-tab-btn ${activeTab === 'checkout_pixels' ? 'active' : ''}`}
            onClick={() => setActiveTab('checkout_pixels')}
            data-testid="tab-product-checkout-pixels"
          >
            <Sliders size={15} />
            <span>Checkout & Pixels</span>
          </button>
        </div>

        {/* Formulário com Conteúdo da Aba Ativa */}
        <form onSubmit={handleSubmit} noValidate>
          {activeTab === 'general' && (
            <ProductGeneralTab
              formData={formData}
              setFormData={setFormData}
              errors={errors}
              handleNameChange={handleNameChange}
              handleSlugChange={handleSlugChange}
            />
          )}

          {activeTab === 'pricing' && (
            <ProductPricingTab
              formData={formData}
              setFormData={setFormData}
              errors={errors}
              handleDiscountChange={handleDiscountChange}
            />
          )}

          {activeTab === 'installments' && (
            <ProductInstallmentsTab
              formData={formData}
              setFormData={setFormData}
            />
          )}

          {activeTab === 'checkout_pixels' && (
            <ProductCheckoutPixelsTab
              formData={formData}
              setFormData={setFormData}
            />
          )}

          {/* Rodapé com exatamente 1 botão de fechar/cancelar e 1 botão de ação principal */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '18px', marginTop: '16px', borderTop: '1px solid #f1f5f9' }}>
            <button
              type="button"
              className="secondary-action-btn"
              onClick={onCancel}
              disabled={loading}
              data-testid="cancel-product-btn"
            >
              <X size={15} />
              <span>Cancelar</span>
            </button>
            <button
              type="submit"
              className="primary-action-btn"
              disabled={loading}
              data-testid="save-product-btn"
            >
              <Check size={15} />
              <span>{loading ? 'Salvando...' : product ? 'Salvar Alterações' : 'Criar Produto'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
