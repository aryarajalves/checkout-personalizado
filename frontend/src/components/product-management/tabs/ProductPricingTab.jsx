import React from 'react';
import { DollarSign, Percent, Wallet } from 'lucide-react';

export default function ProductPricingTab({
  formData,
  setFormData,
  errors,
  handleDiscountChange,
}) {
  return (
    <div className="product-tab-content">
      {/* Grid de Preços */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
        <div className="form-group">
          <label>Preço em Reais (BRL) *</label>
          <input
            type="number"
            step="0.01"
            min="0"
            className="form-control-modern"
            placeholder="97.00"
            value={formData.price_brl}
            onChange={(e) => setFormData((p) => ({ ...p, price_brl: e.target.value }))}
            data-testid="input-product-price-brl"
          />
          {errors.price_brl && (
            <span style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', display: 'block' }}>
              {errors.price_brl}
            </span>
          )}
        </div>

        <div className="form-group">
          <label>Preço em Dólar / USDC</label>
          <input
            type="number"
            step="0.01"
            min="0"
            className="form-control-modern"
            placeholder="20.00 (opcional)"
            value={formData.price_usd}
            onChange={(e) => setFormData((p) => ({ ...p, price_usd: e.target.value }))}
            data-testid="input-product-price-usd"
          />
          <span style={{ color: '#64748b', fontSize: '11.5px', marginTop: '3px', display: 'block' }}>
            Valor internacional cobrado em cripto/stablecoin.
          </span>
        </div>
      </div>

      {/* Métodos de Pagamento Permitidos */}
      <div className="form-group">
        <label>Métodos de Pagamento Permitidos</label>
        <select
          className="form-control-modern"
          value={formData.payment_methods}
          onChange={(e) => setFormData((p) => ({ ...p, payment_methods: e.target.value }))}
          data-testid="select-product-payment-methods"
        >
          <option value="all">Todos (Pix, Cartão e Criptomoedas)</option>
          <option value="pix_card">Apenas Tradicional (Pix e Cartão)</option>
          <option value="crypto_only">Apenas Criptomoedas (MetaMask)</option>
        </select>
      </div>

      {/* Seção de Descontos à Vista */}
      <div style={{ marginTop: '4px', paddingTop: '12px', borderTop: '1px solid #f1f5f9' }}>
        <div className="product-tab-section-header">
          <Percent size={15} color="#0284c7" />
          <span className="product-tab-section-title">Descontos à Vista</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginTop: '12px' }}>
          {/* Desconto Pix */}
          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label>Desconto Pix (%)</label>
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#0284c7' }}>
                {formData.pix_discount_percent !== '' ? `${formData.pix_discount_percent}%` : '0%'}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '4px' }}>
              <input
                type="range"
                min="0"
                max="100"
                step="1"
                className="discount-range-slider pix-slider"
                value={formData.pix_discount_percent !== '' ? formData.pix_discount_percent : 0}
                onChange={(e) => handleDiscountChange('pix_discount_percent', e.target.value)}
                data-testid="slider-product-pix-discount"
                style={{
                  flex: 1,
                  background: Number(formData.pix_discount_percent) > 0
                    ? `linear-gradient(to right, #0284c7 0%, #0284c7 ${formData.pix_discount_percent}%, #e2e8f0 ${formData.pix_discount_percent}%, #e2e8f0 100%)`
                    : '#e2e8f0'
                }}
              />
              <input
                type="number"
                step="0.5"
                min="0"
                max="100"
                className="form-control-modern"
                placeholder="0"
                value={formData.pix_discount_percent}
                onChange={(e) => handleDiscountChange('pix_discount_percent', e.target.value)}
                data-testid="input-product-pix-discount"
                style={{ width: '75px', textAlign: 'center' }}
              />
            </div>
            <span style={{ color: '#64748b', fontSize: '11.5px', marginTop: '3px', display: 'block' }}>
              Desconto à vista no Pix (0 a 100%).
            </span>
            {errors.pix_discount_percent && (
              <span style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                {errors.pix_discount_percent}
              </span>
            )}
          </div>

          {/* Desconto Cripto */}
          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label>Desconto Cripto (%)</label>
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#10b981' }}>
                {formData.crypto_discount_percent !== '' ? `${formData.crypto_discount_percent}%` : '0%'}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '4px' }}>
              <input
                type="range"
                min="0"
                max="100"
                step="1"
                className="discount-range-slider crypto-slider"
                value={formData.crypto_discount_percent !== '' ? formData.crypto_discount_percent : 0}
                onChange={(e) => handleDiscountChange('crypto_discount_percent', e.target.value)}
                data-testid="slider-product-crypto-discount"
                style={{
                  flex: 1,
                  background: Number(formData.crypto_discount_percent) > 0
                    ? `linear-gradient(to right, #10b981 0%, #10b981 ${formData.crypto_discount_percent}%, #e2e8f0 ${formData.crypto_discount_percent}%, #e2e8f0 100%)`
                    : '#e2e8f0'
                }}
              />
              <input
                type="number"
                step="0.5"
                min="0"
                max="100"
                className="form-control-modern"
                placeholder="0"
                value={formData.crypto_discount_percent}
                onChange={(e) => handleDiscountChange('crypto_discount_percent', e.target.value)}
                data-testid="input-product-crypto-discount"
                style={{ width: '75px', textAlign: 'center' }}
              />
            </div>
            <span style={{ color: '#64748b', fontSize: '11.5px', marginTop: '3px', display: 'block' }}>
              Desconto em Cripto (0 a 100%).
            </span>
            {errors.crypto_discount_percent && (
              <span style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                {errors.crypto_discount_percent}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
