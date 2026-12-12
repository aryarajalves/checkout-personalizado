import React from 'react';
import { CreditCard, Percent, Eye } from 'lucide-react';
import { calculateClientInstallments } from './installmentApi';

export default function ProductInstallmentFields({ formData, setFormData }) {
  const maxInst = parseInt(formData.max_installments || 12, 10);
  const interestPayer = formData.interest_payer || 'producer';
  const freeInst = interestPayer === 'buyer' ? 1 : parseInt(formData.free_installments_count || 1, 10);
  const interestRate = formData.interest_rate_percent !== undefined && formData.interest_rate_percent !== ''
    ? parseFloat(formData.interest_rate_percent)
    : 2.99;

  const basePrice = parseFloat(formData.price_brl) > 0 ? parseFloat(formData.price_brl) : 100.0;
  const isFallbackPrice = !(parseFloat(formData.price_brl) > 0);

  const installmentOptions = calculateClientInstallments({
    totalPriceBrl: basePrice,
    maxInstallments: maxInst,
    freeInstallmentsCount: freeInst,
    interestRatePercent: interestRate,
    interestPayer: interestPayer,
    formatCurrencyFn: (val) => `R$ ${val.toFixed(2).replace('.', ',')}`,
  });

  const handleMaxChange = (e) => {
    const val = parseInt(e.target.value, 10);
    setFormData((prev) => ({
      ...prev,
      max_installments: val,
      free_installments_count: 1,
    }));
  };

  const handleInterestRateChange = (e) => {
    const val = e.target.value;
    if (val === '') {
      setFormData((prev) => ({ ...prev, interest_rate_percent: '' }));
      return;
    }
    let num = parseFloat(val);
    if (isNaN(num)) num = 0;
    if (num < 0) num = 0;
    if (num > 20) num = 20;
    setFormData((prev) => ({ ...prev, interest_rate_percent: num }));
  };

  const handlePayerChange = (payer) => {
    setFormData((prev) => ({
      ...prev,
      interest_payer: payer,
      free_installments_count: 1,
    }));
  };

  return (
    <div
      style={{
        marginBottom: '20px',
        padding: '16px',
        backgroundColor: '#f8fafc',
        border: '1px solid #e2e8f0',
        borderRadius: '12px',
      }}
      data-testid="installment-rules-config-section"
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
        <CreditCard size={18} color="#0284c7" />
        <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>
          Regras de Parcelamento no Cartão de Crédito
        </h4>
      </div>

      <p style={{ margin: '0 0 14px', fontSize: '12px', color: '#64748b', lineHeight: 1.4 }}>
        Defina o limite de parcelas para este produto, quantas são sem juros e a taxa mensal para proteger sua margem.
      </p>

      {/* Grid: Máximo de Parcelas e Quem Arca com os Juros */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: interestPayer === 'buyer' ? '14px' : '16px' }}>
        <div className="form-group" style={{ margin: 0 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>
            <span>Limite Máximo de Parcelas</span>
          </label>
          <select
            className="form-control-modern"
            value={formData.max_installments || 12}
            onChange={handleMaxChange}
            data-testid="select-product-max-installments"
            style={{ marginTop: '4px', fontSize: '13px' }}
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                Até {n}x {n === 1 ? '(Somente à vista)' : ''}
              </option>
            ))}
          </select>
          <span style={{ color: '#64748b', fontSize: '11px', marginTop: '3px', display: 'block' }}>
            Máximo permitido no checkout
          </span>
        </div>

        <div className="form-group" style={{ margin: 0 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>
            <span>Quem Arca com os Juros?</span>
          </label>
          <select
            className="form-control-modern"
            value={interestPayer}
            onChange={(e) => handlePayerChange(e.target.value)}
            data-testid="select-interest-payer"
            style={{ marginTop: '4px', fontSize: '13px' }}
          >
            <option value="producer">Produtor Absorve (Padrão - Todas sem juros)</option>
            <option value="buyer">Comprador Paga (1x sem juros, juros a partir de 2x)</option>
          </select>
          <span style={{ color: '#64748b', fontSize: '11px', marginTop: '3px', display: 'block' }}>
            {interestPayer === 'producer'
              ? 'O produtor assume a taxa de parcelamento em todas as parcelas.'
              : '1x à vista sem juros. O comprador paga o acréscimo de juros a partir da 2ª parcela.'}
          </span>
        </div>
      </div>

      {/* Taxa de Juros Mensal (exibida apenas quando o comprador paga os juros) */}
      {interestPayer === 'buyer' && (
        <div style={{ marginBottom: '16px' }}>
          <div className="form-group" style={{ margin: 0, maxWidth: '280px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>
              <Percent size={14} color="#0284c7" />
              <span>Taxa de Juros (% a.m.)</span>
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              max="20"
              className="form-control-modern"
              placeholder="2.99"
              value={formData.interest_rate_percent !== undefined ? formData.interest_rate_percent : 2.99}
              onChange={handleInterestRateChange}
              data-testid="input-product-interest-rate"
              style={{ marginTop: '4px', fontSize: '13px' }}
            />
            <span style={{ color: '#64748b', fontSize: '11px', marginTop: '3px', display: 'block' }}>
              Padrão de mercado: 2.99% a.m.
            </span>
          </div>
        </div>
      )}

      {/* Opção A: Grid de Cards de Prévia das Parcelas em Tempo Real */}
      <div
        style={{
          borderTop: '1px solid #e2e8f0',
          paddingTop: '14px',
          marginTop: '6px',
        }}
        data-testid="installment-preview-container"
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Eye size={15} color="#0284c7" />
            <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#0f172a' }}>
              Prévia do Parcelamento (Como o cliente verá no checkout)
            </span>
          </div>
          <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 500 }}>
            Simulado para: <strong>R$ {basePrice.toFixed(2).replace('.', ',')}</strong> {isFallbackPrice ? '(exemplo)' : ''}
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
            gap: '8px',
            marginTop: '10px',
          }}
          data-testid="installment-preview-grid"
        >
          {installmentOptions.map((opt) => (
            <div
              key={opt.installments}
              style={{
                padding: '10px 12px',
                backgroundColor: opt.hasInterest ? '#fffbeb' : '#f0fdf4',
                border: opt.hasInterest ? '1px solid #fde68a' : '1px solid #bbf7d0',
                borderRadius: '10px',
                display: 'flex',
                flexDirection: 'column',
                gap: '2px',
                boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
                transition: 'all 0.15s ease',
              }}
              data-testid={`preview-installment-${opt.installments}x`}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '12.5px', fontWeight: 800, color: '#0f172a' }}>
                  {opt.installments}x
                </span>
                <span
                  style={{
                    fontSize: '9.5px',
                    fontWeight: 700,
                    padding: '2px 5px',
                    borderRadius: '5px',
                    backgroundColor: opt.hasInterest ? '#fef3c7' : '#dcfce7',
                    color: opt.hasInterest ? '#b45309' : '#15803d',
                    textTransform: 'uppercase',
                    letterSpacing: '0.02em',
                  }}
                >
                  {opt.hasInterest ? 'Com juros' : 'Sem juros'}
                </span>
              </div>

              <div
                style={{
                  fontSize: '14.5px',
                  fontWeight: 800,
                  color: opt.hasInterest ? '#92400e' : '#166534',
                  marginTop: '2px',
                  lineHeight: 1.2,
                }}
              >
                R$ {opt.installmentValue.toFixed(2).replace('.', ',')}
              </div>

              <div style={{ fontSize: '10.5px', color: '#64748b', marginTop: '2px', fontWeight: 500 }}>
                Total: R$ {opt.totalAmount.toFixed(2).replace('.', ',')}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
