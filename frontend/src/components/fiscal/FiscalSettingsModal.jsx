import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, AlertCircle, Loader2, Sparkles, Key, Building2, Calendar, FileText, Eye, EyeOff } from 'lucide-react';
import { fetchFiscalSettings, updateFiscalSettings, testFiscalConnection } from './fiscalApi';

export default function FiscalSettingsModal({ isOpen, onClose, onSaved }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);

  const [formData, setFormData] = useState({
    api_key: '',
    company_id: '',
    enable_auto_emission: true,
    default_warranty_days: '',
    municipal_service_code: '',
    cnae_code: '',
    service_description: '',
    deduct_refunds: true,
    environment: 'production'
  });

  const [apiKeyMasked, setApiKeyMasked] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;
    setLoading(true);
    setError(null);
    setTestResult(null);

    fetchFiscalSettings()
      .then((data) => {
        if (!isMounted) return;
        setFormData({
          api_key: '',
          company_id: data.company_id || '',
          enable_auto_emission: data.enable_auto_emission !== false,
          default_warranty_days: (data.default_warranty_days !== undefined && data.default_warranty_days !== null && data.default_warranty_days !== '') ? String(data.default_warranty_days) : '',
          municipal_service_code: data.municipal_service_code || '',
          cnae_code: data.cnae_code || '',
          service_description: data.service_description || '',
          deduct_refunds: data.deduct_refunds !== false,
          environment: data.environment || 'production'
        });
        setApiKeyMasked(data.api_key_masked || '');
      })
      .catch((err) => {
        if (isMounted) setError(err.message);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => { isMounted = false; };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await testFiscalConnection();
      setTestResult({ success: res.success, message: res.message });
    } catch (err) {
      setTestResult({ success: false, message: err.message });
    } finally {
      setTesting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(false);

    try {
      const payload = { ...formData };
      if (!payload.api_key.trim()) {
        delete payload.api_key;
      }
      payload.default_warranty_days = payload.default_warranty_days !== '' ? (parseInt(payload.default_warranty_days, 10) || 7) : 7;

      await updateFiscalSettings(payload);
      setSuccess(true);
      if (onSaved) onSaved();
      setTimeout(() => {
        setSuccess(false);
        onClose();
      }, 1200);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fiscal-modal-backdrop"
      data-testid="fiscal-settings-modal"
      style={{
        position: 'fixed',
        top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.6)',
        backdropFilter: 'blur(4px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px'
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className="fiscal-modal-content"
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '580px',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.15)',
          color: '#0f172a',
          padding: '24px'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px', height: '36px', borderRadius: '10px',
              backgroundColor: 'rgba(2, 132, 199, 0.1)', border: '1px solid #bae6fd',
              display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0284c7'
            }}>
              <FileText size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: '#0f172a' }}>Configurações eNotas Gateway</h3>
              <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>Automação de NFS-e com Agendamento Pós-Garantia</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px' }}
          >
            <X size={20} />
          </button>
        </div>

        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
            <Loader2 size={32} className="animate-spin" style={{ margin: '0 auto 12px auto' }} />
            <p>Carregando parâmetros fiscais...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} autoComplete="off" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {error && (
              <div style={{ padding: '10px 14px', backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid #ef4444', borderRadius: '8px', color: '#dc2626', fontSize: '13px', display: 'flex', gap: '8px', alignItems: 'center' }}>
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}
            {success && (
              <div style={{ padding: '10px 14px', backgroundColor: 'rgba(16, 185, 129, 0.1)', border: '1px solid #10b981', borderRadius: '8px', color: '#059669', fontSize: '13px', display: 'flex', gap: '8px', alignItems: 'center' }}>
                <CheckCircle2 size={16} />
                <span>Configurações fiscais salvas com sucesso!</span>
              </div>
            )}

            {/* Chave de API */}
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                <Key size={14} color="#0284c7" />
                <span>Chave de API do eNotas (API Key)</span>
              </label>
              <div className="password-input-wrapper">
                <input
                  type={showApiKey ? 'text' : 'password'}
                  name="api_key"
                  autoComplete="new-password"
                  data-lpignore="true"
                  value={formData.api_key}
                  onChange={handleChange}
                  placeholder={apiKeyMasked ? `Chave ativa: ${apiKeyMasked}` : 'Cole aqui sua API Key do eNotas'}
                  style={{ width: '100%', padding: '10px 40px 10px 12px', backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', color: '#0f172a', fontSize: '13px', boxSizing: 'border-box' }}
                  data-testid="input-enotas-api-key"
                />
                <button
                  type="button"
                  className="toggle-visibility-btn"
                  onClick={() => setShowApiKey(!showApiKey)}
                  title="Mostrar/Ocultar"
                  aria-label="Mostrar ou ocultar chave"
                  data-testid="toggle-enotas-api-key"
                >
                  {showApiKey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <span style={{ fontSize: '11px', color: '#64748b', marginTop: '4px', display: 'block' }}>
                Obtida em: eNotas Gateway &gt; Configurações da Conta &gt; Chave de Acesso API.
              </span>
            </div>

            {/* ID da Empresa */}
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                <Building2 size={14} color="#0284c7" />
                <span>ID da Empresa no eNotas</span>
              </label>
              <input
                type="text"
                name="company_id"
                autoComplete="off"
                data-lpignore="true"
                value={formData.company_id}
                onChange={handleChange}
                placeholder="Ex: 507f1f77bcf86cd799439011"
                style={{ width: '100%', padding: '10px 12px', backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', color: '#0f172a', fontSize: '13px', boxSizing: 'border-box' }}
              />
            </div>

            {/* Grid: Dias de Garantia e Ambiente */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                  <Calendar size={14} color="#d97706" />
                  <span>Dias de Garantia Padrão</span>
                </label>
                <input
                  type="number"
                  name="default_warranty_days"
                  min="0"
                  max="90"
                  placeholder="Ex: 7"
                  value={formData.default_warranty_days}
                  onChange={handleChange}
                  style={{ width: '100%', padding: '10px 12px', backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', color: '#0f172a', fontSize: '13px', boxSizing: 'border-box' }}
                />
                <span style={{ fontSize: '11px', color: '#64748b', marginTop: '2px', display: 'block' }}>
                  {formData.default_warranty_days ? `Nota agendada para emitir após ${formData.default_warranty_days} dias da compra.` : 'Padrão: 7 dias de garantia.'}
                </span>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                  Ambiente
                </label>
                <select
                  name="environment"
                  value={formData.environment}
                  onChange={handleChange}
                  style={{ width: '100%', padding: '10px 12px', backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', color: '#0f172a', fontSize: '13px', boxSizing: 'border-box' }}
                >
                  <option value="production">Produção (Validade Jurídica)</option>
                  <option value="sandbox">Sandbox (Ambiente de Testes)</option>
                </select>
              </div>
            </div>

            {/* Código de Serviço Municipal e CNAE */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                  Código Serviço Municipal
                </label>
                <input
                  type="text"
                  name="municipal_service_code"
                  autoComplete="off"
                  value={formData.municipal_service_code}
                  onChange={handleChange}
                  placeholder="Ex: 01.07 ou 1.07"
                  style={{ width: '100%', padding: '10px 12px', backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', color: '#0f172a', fontSize: '13px', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                  CNAE do Emitente
                </label>
                <input
                  type="text"
                  name="cnae_code"
                  autoComplete="off"
                  value={formData.cnae_code}
                  onChange={handleChange}
                  placeholder="Ex: 8599-6/04"
                  style={{ width: '100%', padding: '10px 12px', backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', color: '#0f172a', fontSize: '13px', boxSizing: 'border-box' }}
                />
              </div>
            </div>

            {/* Descrição Padrão na NFS-e */}
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                Discriminação dos Serviços na Nota
              </label>
              <input
                type="text"
                name="service_description"
                autoComplete="off"
                value={formData.service_description}
                onChange={handleChange}
                placeholder="Ex: Acesso a curso e treinamento online"
                style={{ width: '100%', padding: '10px 12px', backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', color: '#0f172a', fontSize: '13px', boxSizing: 'border-box' }}
              />
            </div>

            {/* Toggles de Automação e Reembolso */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '4px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '13px', color: '#334155' }}>
                <input
                  type="checkbox"
                  name="enable_auto_emission"
                  checked={formData.enable_auto_emission}
                  onChange={handleChange}
                  style={{ width: '18px', height: '18px', accentColor: '#0284c7' }}
                />
                <span>Habilitar emissão automática de NFS-e para vendas aprovadas</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '13px', color: '#334155' }}>
                <input
                  type="checkbox"
                  name="deduct_refunds"
                  checked={formData.deduct_refunds}
                  onChange={handleChange}
                  style={{ width: '18px', height: '18px', accentColor: '#0284c7' }}
                />
                <span>Cancelar agendamento automaticamente caso a venda seja reembolsada</span>
              </label>
            </div>

            {/* Resultado do Teste de Conexão */}
            {testResult && (
              <div style={{
                padding: '10px 14px',
                borderRadius: '8px',
                fontSize: '12.5px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                backgroundColor: testResult.success ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                border: `1px solid ${testResult.success ? '#10b981' : '#ef4444'}`,
                color: testResult.success ? '#059669' : '#dc2626'
              }}>
                {testResult.success ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                <span>{testResult.message}</span>
              </div>
            )}

            {/* Botões de Ação */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '12px' }}>
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testing}
                style={{
                  padding: '10px 16px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  color: '#475569',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                {testing ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} color="#0284c7" />}
                <span>Testar Conexão</span>
              </button>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  onClick={onClose}
                  style={{
                    padding: '10px 16px',
                    backgroundColor: '#f1f5f9',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    color: '#475569',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    padding: '10px 20px',
                    backgroundColor: '#0284c7',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#ffffff',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  {saving && <Loader2 size={14} className="animate-spin" />}
                  <span>Salvar Configurações</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
