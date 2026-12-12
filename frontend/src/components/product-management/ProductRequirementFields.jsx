import React from 'react';
import { ShieldCheck, MapPin, Smartphone } from 'lucide-react';

export default function ProductRequirementFields({ formData, setFormData }) {
  const addressMode = formData.require_shipping_address
    ? 'shipping'
    : formData.require_billing_address
      ? 'billing'
      : 'none';

  const handleAddressModeChange = (mode) => {
    setFormData((p) => ({
      ...p,
      require_billing_address: mode === 'billing',
      require_shipping_address: mode === 'shipping',
    }));
  };

  const addressOptions = [
    {
      value: 'none',
      title: 'Não exigir endereço',
      description: 'Checkout mais rápido e sem atrito; ideal para infoprodutos de ticket baixo/médio.',
      testId: 'radio-address-mode-none',
    },
    {
      value: 'billing',
      title: 'Apenas no Cartão (Cobrança & Antifraude)',
      description: 'Solicita CEP e endereço completo somente no Cartão para maximizar aprovação em tickets altos.',
      testId: 'radio-address-mode-billing',
    },
    {
      value: 'shipping',
      title: 'Sempre / Produto Físico (Todas as formas de pagamento)',
      description: 'Solicita CEP e endereço de entrega completo para Pix, Cartão, Boleto e Cripto.',
      testId: 'radio-address-mode-shipping',
    },
  ];

  return (
    <div className="product-requirements-container" data-testid="product-requirements-fields" style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
      {/* Habilitar Carteiras Digitais no Mobile (Apple Pay & Google Pay) */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '12px 14px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px' }}>
        <input
          type="checkbox"
          id="product-enable-digital-wallets-toggle"
          checked={formData.enable_digital_wallets !== false}
          onChange={() => setFormData((p) => ({ ...p, enable_digital_wallets: p.enable_digital_wallets === false }))}
          data-testid="toggle-product-enable-digital-wallets"
          style={{ width: '18px', height: '18px', accentColor: '#0284c7', cursor: 'pointer', marginTop: '2px' }}
        />
        <div>
          <label htmlFor="product-enable-digital-wallets-toggle" style={{ color: '#0f172a', fontSize: '13.5px', fontWeight: 600, cursor: 'pointer', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Smartphone size={15} style={{ color: '#0284c7' }} />
            <span>Habilitar Carteiras Digitais no Mobile (Apple Pay & Google Pay)</span>
          </label>
          <span style={{ color: '#64748b', fontSize: '12px', marginTop: '2px', display: 'block' }}>
            Exibe botões de pagamento express em 1 toque autenticados por biometria / Face ID para dispositivos iOS e Android.
          </span>
        </div>
      </div>

      {/* Exigir CPF */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '12px 14px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px' }}>
        <input
          type="checkbox"
          id="product-require-cpf-toggle"
          checked={Boolean(formData.require_cpf)}
          onChange={() => setFormData((p) => ({ ...p, require_cpf: !p.require_cpf }))}
          data-testid="toggle-product-require-cpf"
          style={{ width: '18px', height: '18px', accentColor: '#0284c7', cursor: 'pointer', marginTop: '2px' }}
        />
        <div>
          <label htmlFor="product-require-cpf-toggle" style={{ color: '#0f172a', fontSize: '13.5px', fontWeight: 600, cursor: 'pointer', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
            <ShieldCheck size={15} style={{ color: '#0284c7' }} />
            <span>Exigir CPF do comprador no checkout</span>
          </label>
          <span style={{ color: '#64748b', fontSize: '12px', marginTop: '2px', display: 'block' }}>
            Por padrão, o CPF é opcional para maior conversão. Ative se precisar do documento para emissão fiscal.
          </span>
        </div>
      </div>

      {/* Coleta de Endereço no Checkout (ViaCEP) */}
      <div
        data-testid="product-address-mode-group"
        style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '12px 14px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#0f172a', fontSize: '13.5px', fontWeight: 600 }}>
          <MapPin size={15} style={{ color: '#0284c7' }} />
          <span>Coleta de Endereço no Checkout (ViaCEP)</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {addressOptions.map((opt) => {
            const isSelected = addressMode === opt.value;
            return (
              <label
                key={opt.value}
                htmlFor={`product-address-mode-${opt.value}`}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  padding: '10px 12px',
                  backgroundColor: isSelected ? '#eff6ff' : '#ffffff',
                  border: `1px solid ${isSelected ? '#38bdf8' : '#e2e8f0'}`,
                  borderRadius: '8px',
                  cursor: 'pointer',
                  margin: 0,
                  transition: 'border-color 0.15s, background-color 0.15s',
                }}
              >
                <input
                  type="radio"
                  name="product_address_mode"
                  id={`product-address-mode-${opt.value}`}
                  value={opt.value}
                  checked={isSelected}
                  onChange={() => handleAddressModeChange(opt.value)}
                  data-testid={opt.testId}
                  style={{ width: '16px', height: '16px', accentColor: '#0284c7', cursor: 'pointer', marginTop: '2px', flexShrink: 0 }}
                />
                <div>
                  <span style={{ color: '#0f172a', fontSize: '13px', fontWeight: 600, display: 'block' }}>
                    {opt.title}
                  </span>
                  <span style={{ color: '#64748b', fontSize: '12px', marginTop: '2px', display: 'block' }}>
                    {opt.description}
                  </span>
                </div>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}
