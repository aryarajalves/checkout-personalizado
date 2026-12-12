import React from 'react';
import { FileText, QrCode, Percent, Eye } from 'lucide-react';

export default function ProductAsaasInstallmentFields({ formData, setFormData }) {
  const isEnabled = Boolean(formData.enable_asaas_installments);
  const maxInst = parseInt(formData.asaas_max_installments || 12, 10);
  const interestPayer = formData.asaas_interest_payer || 'producer';
  const freeInst = interestPayer === 'buyer' ? 1 : parseInt(formData.asaas_free_installments_count || 1, 10);
  const interestRate = formData.asaas_interest_percent !== undefined && formData.asaas_interest_percent !== ''
    ? parseFloat(formData.asaas_interest_percent)
    : 0;
  const requireEntryPix = formData.asaas_require_entry_pix !== undefined ? Boolean(formData.asaas_require_entry_pix) : true;

  const basePrice = parseFloat(formData.price_brl) > 0 ? parseFloat(formData.price_brl) : 100.0;
  const isFallbackPrice = !(parseFloat(formData.price_brl) > 0);

  const handleToggle = (checked) => {
    setFormData((prev) => ({
      ...prev,
      enable_asaas_installments: checked,
      asaas_max_installments: prev.asaas_max_installments || 12,
      asaas_free_installments_count: prev.asaas_free_installments_count || 1,
      asaas_interest_percent: prev.asaas_interest_percent !== undefined ? prev.asaas_interest_percent : 0,
      asaas_interest_payer: prev.asaas_interest_payer || 'producer',
      asaas_require_entry_pix: prev.asaas_require_entry_pix !== undefined ? prev.asaas_require_entry_pix : true,
    }));
  };

  const handleMaxChange = (e) => {
    const val = parseInt(e.target.value, 10);
    setFormData((prev) => ({
      ...prev,
      asaas_max_installments: val,
      asaas_free_installments_count: 1,
    }));
  };

  const handleInterestChange = (e) => {
    const val = e.target.value;
    if (val === '') {
      setFormData((prev) => ({ ...prev, asaas_interest_percent: '' }));
      return;
    }
    let num = parseFloat(val);
    if (isNaN(num)) num = 0;
    if (num < 0) num = 0;
    if (num > 20) num = 20;
    setFormData((prev) => ({ ...prev, asaas_interest_percent: num }));
  };

  const handlePayerChange = (payer) => {
    setFormData((prev) => ({
      ...prev,
      asaas_interest_payer: payer,
      asaas_free_installments_count: 1,
    }));
  };

  const handleEntryPixToggle = (checked) => {
    setFormData((prev) => ({
      ...prev,
      asaas_require_entry_pix: checked,
    }));
  };

  const installmentOptions = Array.from({ length: Math.max(1, maxInst - 1) }, (_, i) => {
    const n = i + 2;
    const appliesInterest = interestPayer === 'buyer' && n > freeInst && interestRate > 0;
    const total = appliesInterest ? basePrice * (1 + (interestRate / 100) * n) : basePrice;
    const installmentVal = total / n;
    return {
      installments: n,
      installmentValue: installmentVal,
      totalAmount: total,
      hasInterest: appliesInterest,
    };
  });

  return (
    <div
      style={{
        marginBottom: '20px',
        padding: '16px',
        backgroundColor: '#f8fafc',
        border: '1px solid #e2e8f0',
        borderRadius: '12px',
      }}
      data-testid="asaas-installments-config-section"
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <FileText size={18} color="#059669" />
          <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>
            Boleto & Pix Parcelado (Carnê Asaas)
          </h4>
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}>
          <input
            type="checkbox"
            checked={isEnabled}
            onChange={(e) => handleToggle(e.target.checked)}
            data-testid="toggle-asaas-installments"
          />
          <span>{isEnabled ? 'Habilitado' : 'Desabilitado'}</span>
        </label>
      </div>

      <p style={{ margin: '0 0 14px', fontSize: '12px', color: '#64748b', lineHeight: 1.4 }}>
        Permita que compradores sem limite no cartão comprem parcelado via Carnê Bancário e BolePix emitidos pelo Asaas.
      </p>

      {isEnabled && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Grid: Máximo de Parcelas e Quem Arca com os Juros */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>
                Máximo de Parcelas no Carnê
              </label>
              <select
                className="form-control-modern"
                value={maxInst}
                onChange={handleMaxChange}
                data-testid="select-asaas-max-installments"
                style={{ marginTop: '4px', fontSize: '13px' }}
              >
                {[2, 3, 4, 5, 6, 8, 10, 12, 18, 24].map((n) => (
                  <option key={n} value={n}>
                    Até {n}x mensais
                  </option>
                ))}
              </select>
              <span style={{ color: '#64748b', fontSize: '11px', marginTop: '3px', display: 'block' }}>
                Número máximo de parcelas que o comprador poderá escolher.
              </span>
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>
                <span>Quem Arca com os Juros do Carnê?</span>
              </label>
              <select
                className="form-control-modern"
                value={interestPayer}
                onChange={(e) => handlePayerChange(e.target.value)}
                data-testid="select-asaas-interest-payer"
                style={{ marginTop: '4px', fontSize: '13px' }}
              >
                <option value="producer">Produtor Absorve (Padrão - Todas sem juros)</option>
                <option value="buyer">Comprador Paga (1x sem juros, juros a partir de 2x)</option>
              </select>
              <span style={{ color: '#64748b', fontSize: '11px', marginTop: '3px', display: 'block' }}>
                {interestPayer === 'producer'
                  ? 'O produtor assume qualquer taxa de parcelamento no carnê.'
                  : '1x à vista sem juros. O comprador paga o acréscimo de juros a partir da 2ª parcela.'}
              </span>
            </div>
          </div>

          {/* Acréscimo (% a.m.) (exibido apenas quando o comprador paga os juros) */}
          {interestPayer === 'buyer' && (
            <div className="form-group" style={{ margin: 0, maxWidth: '280px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>
                <Percent size={14} color="#059669" />
                <span>Juros / Acréscimo (% a.m.)</span>
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="20"
                className="form-control-modern"
                placeholder="0.00"
                value={formData.asaas_interest_percent !== undefined ? formData.asaas_interest_percent : 0}
                onChange={handleInterestChange}
                data-testid="input-asaas-interest-percent"
                style={{ marginTop: '4px', fontSize: '13px' }}
              />
              <span style={{ color: '#64748b', fontSize: '11px', marginTop: '3px', display: 'block' }}>
                Acréscimo percentual cobrado do comprador a cada parcela (0 = sem juros).
              </span>
            </div>
          )}

          {/* Opção Entrada Pix */}
          <div
            style={{
              padding: '12px',
              backgroundColor: '#ecfdf5',
              border: '1px solid #a7f3d0',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
            }}
          >
            <input
              type="checkbox"
              id="require-entry-pix-toggle"
              checked={requireEntryPix}
              onChange={(e) => handleEntryPixToggle(e.target.checked)}
              data-testid="toggle-asaas-require-entry-pix"
              style={{ marginTop: '3px', cursor: 'pointer' }}
            />
            <div>
              <label
                htmlFor="require-entry-pix-toggle"
                style={{ fontSize: '13px', fontWeight: 600, color: '#065f46', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <QrCode size={15} color="#059669" />
                Exigir Entrada Imediata via Pix (1ª Parcela)
              </label>
              <p style={{ margin: '4px 0 0', fontSize: '11.5px', color: '#047857', lineHeight: 1.4 }}>
                Recomendado: o comprador paga a 1ª parcela no Pix para aprovação e liberação imediata do produto. As parcelas seguintes são enviadas por carnê/e-mail com vencimento mensal.
              </p>
            </div>
          </div>

          {/* Opção A: Grid de Cards de Prévia das Parcelas em Tempo Real */}
          <div
            style={{
              borderTop: '1px solid #e2e8f0',
              paddingTop: '14px',
              marginTop: '6px',
            }}
            data-testid="asaas-installment-preview-container"
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Eye size={15} color="#059669" />
                <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#0f172a' }}>
                  Prévia do Parcelamento no Carnê (Como o cliente verá no checkout)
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
              data-testid="asaas-installment-preview-grid"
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
                  data-testid={`preview-asaas-installment-${opt.installments}x`}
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
      )}
    </div>
  );
}
