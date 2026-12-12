import React from 'react';
import { Link2, Sparkles, CheckCircle2, ShieldCheck } from 'lucide-react';

export default function ProductGeneralTab({
  formData,
  setFormData,
  errors,
  handleNameChange,
  handleSlugChange,
}) {
  return (
    <div className="product-tab-content">
      {/* Nome do Produto */}
      <div className="form-group">
        <label>Nome do Produto *</label>
        <input
          type="text"
          className="form-control-modern"
          placeholder="Ex: Formação Cripto Pro"
          value={formData.name}
          onChange={(e) => handleNameChange(e.target.value)}
          data-testid="input-product-name"
        />
        {errors.name && (
          <span style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', display: 'block' }}>
            {errors.name}
          </span>
        )}
      </div>

      {/* Slug da URL */}
      <div className="form-group">
        <label>Slug da URL de Pagamento *</label>
        <div className="slug-input-container">
          <span className="slug-prefix">/pay/</span>
          <input
            type="text"
            className="slug-text-input"
            placeholder="formacao-cripto-pro"
            value={formData.slug}
            onChange={(e) => handleSlugChange(e.target.value)}
            data-testid="input-product-slug"
          />
        </div>
        {errors.slug && (
          <span style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', display: 'block' }}>
            {errors.slug}
          </span>
        )}
      </div>

      {/* Prazo de Garantia */}
      <div className="form-group">
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
          <ShieldCheck size={16} color="#0284c7" />
          <label style={{ margin: 0, fontWeight: 600 }}>Prazo de Garantia do Produto (Dias)</label>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <select
            className="form-control-modern"
            value={[7, 15, 30].includes(Number(formData.warranty_days)) ? formData.warranty_days : 'custom'}
            onChange={(e) => {
              const val = e.target.value;
              if (val !== 'custom') {
                setFormData((p) => ({ ...p, warranty_days: parseInt(val, 10) }));
              }
            }}
            data-testid="select-product-warranty-preset"
            style={{ flex: 1 }}
          >
            <option value={7}>7 dias (Garantia Padrão / Código do Consumidor)</option>
            <option value={15}>15 dias de garantia</option>
            <option value={30}>30 dias de garantia estendida</option>
            <option value="custom">Outro prazo personalizado...</option>
          </select>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <input
              type="number"
              min="0"
              max="90"
              className="form-control-modern"
              placeholder="7"
              value={formData.warranty_days !== undefined ? formData.warranty_days : 7}
              onChange={(e) => {
                const val = e.target.value === '' ? '' : Math.max(0, Math.min(90, parseInt(e.target.value, 10) || 0));
                setFormData((p) => ({ ...p, warranty_days: val }));
              }}
              data-testid="input-product-warranty-days"
              style={{ width: '80px', textAlign: 'center' }}
            />
            <span style={{ fontSize: '13px', color: '#64748b', fontWeight: 600 }}>dias</span>
          </div>
        </div>
        <span style={{ color: '#64748b', fontSize: '11.5px', marginTop: '4px', display: 'block' }}>
          Exibido no selo de garantia do checkout e utilizado para agendar a emissão de nota fiscal após o término da garantia.
        </span>
      </div>

      {/* Descrição da Oferta */}
      <div className="form-group">
        <label>Descrição da Oferta</label>
        <textarea
          className="form-control-modern"
          rows={3}
          placeholder="Descreva o que o comprador receberá ao pagar..."
          value={formData.description}
          onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
          data-testid="input-product-description"
          style={{ resize: 'vertical' }}
        />
      </div>

      {/* Status do Produto */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '12px 14px',
          backgroundColor: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '10px',
        }}
      >
        <input
          type="checkbox"
          id="product-active-toggle"
          checked={formData.is_active}
          onChange={(e) => setFormData((p) => ({ ...p, is_active: e.target.checked }))}
          data-testid="toggle-product-active"
          style={{ width: '18px', height: '18px', accentColor: '#0284c7', cursor: 'pointer' }}
        />
        <label
          htmlFor="product-active-toggle"
          style={{ color: '#0f172a', fontSize: '13.5px', fontWeight: 600, cursor: 'pointer', margin: 0 }}
        >
          Produto Ativo e liberado para vendas
        </label>
      </div>

      {/* URLs de Entrega e Redirecionamento */}
      <div style={{ marginTop: '4px', paddingTop: '12px', borderTop: '1px solid #f1f5f9' }}>
        <div className="product-tab-section-header">
          <Link2 size={15} color="#0284c7" />
          <span className="product-tab-section-title">Redirecionamento & Entrega</span>
        </div>

        <div className="form-group" style={{ marginTop: '12px' }}>
          <label>URL da Página de Obrigado (Opcional)</label>
          <input
            type="url"
            className="form-control-modern"
            placeholder="https://meusite.com/obrigado (deixe vazio para usar a padrão)"
            value={formData.thank_you_url}
            onChange={(e) => setFormData((p) => ({ ...p, thank_you_url: e.target.value }))}
            data-testid="input-product-thank-you-url"
          />
          <span style={{ color: '#64748b', fontSize: '12px', marginTop: '4px', display: 'block' }}>
            Redireciona o comprador após o pagamento. Se vazio, usará a Página de Obrigado padrão.
          </span>
        </div>

        <div className="form-group" style={{ marginTop: '12px' }}>
          <label>URL da Área de Membros / Entrega do Curso (Opcional)</label>
          <input
            type="url"
            className="form-control-modern"
            placeholder="https://membros.meudominio.com.br/curso"
            value={formData.member_area_url}
            onChange={(e) => setFormData((p) => ({ ...p, member_area_url: e.target.value }))}
            data-testid="input-product-member-area-url"
          />
          <span style={{ color: '#64748b', fontSize: '12px', marginTop: '4px', display: 'block' }}>
            Link de acesso liberado na Central do Comprador e na página de obrigado.
          </span>
        </div>
      </div>
    </div>
  );
}
