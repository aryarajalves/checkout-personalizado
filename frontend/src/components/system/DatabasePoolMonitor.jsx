import React, { useState, useEffect } from 'react';
import {
  Activity,
  Server,
  Bell,
  RefreshCw,
  Send,
  Save,
  CheckCircle,
  AlertTriangle,
  HardDrive,
  Database,
  Sliders,
  Shield,
} from 'lucide-react';
import {
  fetchDatabasePoolTelemetryApi,
  updateDatabasePoolSettingsApi,
  testDatabasePoolWebhookApi,
} from './databasePoolApi';
import HardwareResourceCards from './hardware/HardwareResourceCards';
import HardwareSettingsSection from './hardware/HardwareSettingsSection';
import DatabaseConnectionsTab from './database/DatabaseConnectionsTab';

export default function DatabasePoolMonitor() {
  const [activeTab, setActiveTab] = useState('hardware');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const [telemetry, setTelemetry] = useState(null);
  const [formSettings, setFormSettings] = useState({
    alert_threshold_percent: 60,
    webhook_url: '',
    is_alert_enabled: true,
    cooldown_minutes: 15,
    send_recovery_alert: true,
    ram_alert_threshold_percent: 80,
    cpu_alert_threshold_percent: 85,
    is_resource_alert_enabled: true,
  });

  const showFeedback = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4500);
  };

  useEffect(() => {
    loadTelemetry();
  }, []);

  const loadTelemetry = async (isManual = false) => {
    try {
      if (isManual) setRefreshing(true);
      else setLoading(true);
      const data = await fetchDatabasePoolTelemetryApi();
      setTelemetry(data);
      if (data.settings) {
        setFormSettings({
          alert_threshold_percent: data.settings.alert_threshold_percent ?? 60,
          webhook_url: data.settings.webhook_url ?? '',
          is_alert_enabled: data.settings.is_alert_enabled ?? true,
          cooldown_minutes: data.settings.cooldown_minutes ?? 15,
          send_recovery_alert: data.settings.send_recovery_alert ?? true,
          ram_alert_threshold_percent: data.settings.ram_alert_threshold_percent ?? 80,
          cpu_alert_threshold_percent: data.settings.cpu_alert_threshold_percent ?? 85,
          is_resource_alert_enabled: data.settings.is_resource_alert_enabled ?? true,
        });
      }
      if (isManual) showFeedback('success', 'Métricas de infraestrutura atualizadas com sucesso!');
    } catch (err) {
      showFeedback('error', err.message || 'Erro ao carregar telemetria do sistema.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await updateDatabasePoolSettingsApi(formSettings);
      showFeedback('success', res.message || 'Configurações de alerta salvas com sucesso!');
      await loadTelemetry();
    } catch (err) {
      showFeedback('error', err.message || 'Falha ao salvar configurações.');
    } finally {
      setSaving(false);
    }
  };

  const handleTestWebhook = async () => {
    if (!formSettings.webhook_url) {
      showFeedback('error', 'Informe uma URL de webhook válida para realizar o teste.');
      return;
    }
    try {
      setTesting(true);
      const res = await testDatabasePoolWebhookApi(formSettings.webhook_url);
      showFeedback('success', res.message || 'Webhook de teste disparado com sucesso!');
    } catch (err) {
      showFeedback('error', err.message || 'Erro ao disparar webhook de teste.');
    } finally {
      setTesting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '60px', textAlign: 'center', color: '#64748b' }}>
        <RefreshCw className="animate-spin" size={32} style={{ margin: '0 auto 16px', color: '#3b82f6' }} />
        <p style={{ fontSize: '15px', fontWeight: '500' }}>Conectando ao monitor de infraestrutura e conexões...</p>
      </div>
    );
  }

  const currentUsage = telemetry?.current?.usage_percent ?? 0;
  const ramUsage = telemetry?.hardware?.ram?.usage_percent ?? 0;
  const cpuUsage = telemetry?.hardware?.cpu?.usage_percent ?? 0;

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Toast Feedback */}
      {feedback && (
        <div
          data-testid="telemetry-toast-feedback"
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 9999,
            padding: '12px 20px',
            borderRadius: '10px',
            fontSize: '14px',
            fontWeight: '500',
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
            backgroundColor: feedback.type === 'success' ? '#10b981' : '#ef4444',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          {feedback.type === 'success' ? <CheckCircle size={18} /> : <AlertTriangle size={18} />}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Header Principal */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#1e293b', margin: '0 0 6px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Server size={22} color="#3b82f6" />
            Infraestrutura & Recursos do Servidor
          </h2>
          <p style={{ fontSize: '13px', color: '#64748b', margin: 0 }}>
            Painel organizado por abas com métricas de RAM, CPU, Conexões do PostgreSQL e Webhooks de notificação (Horário Oficial de Brasília).
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadTelemetry(true)}
          disabled={refreshing}
          data-testid="btn-refresh-telemetry"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '9px 16px',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            backgroundColor: '#ffffff',
            color: '#334155',
            fontSize: '13px',
            fontWeight: '600',
            cursor: refreshing ? 'not-allowed' : 'pointer',
          }}
        >
          <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Atualizando...' : 'Atualizar'}
        </button>
      </div>

      {/* Barra de Sub-abas */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          borderBottom: '2px solid #e2e8f0',
          marginBottom: '24px',
          overflowX: 'auto',
          whiteSpace: 'nowrap',
        }}
      >
        <button
          type="button"
          data-testid="subtab-hardware"
          onClick={() => setActiveTab('hardware')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 20px',
            borderRadius: '8px 8px 0 0',
            border: 'none',
            borderBottom: activeTab === 'hardware' ? '3px solid #6366f1' : '3px solid transparent',
            backgroundColor: activeTab === 'hardware' ? '#e0e7ff' : 'transparent',
            color: activeTab === 'hardware' ? '#4338ca' : '#64748b',
            fontWeight: '700',
            fontSize: '14px',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
          }}
        >
          <HardDrive size={17} color={activeTab === 'hardware' ? '#4338ca' : '#64748b'} />
          Recursos do Servidor (RAM & CPU)
          <span style={{ fontSize: '11px', padding: '2px 7px', borderRadius: '10px', backgroundColor: '#ffffff', color: '#4338ca', fontWeight: '800' }}>
            {ramUsage}% RAM
          </span>
        </button>

        <button
          type="button"
          data-testid="subtab-database"
          onClick={() => setActiveTab('database')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 20px',
            borderRadius: '8px 8px 0 0',
            border: 'none',
            borderBottom: activeTab === 'database' ? '3px solid #3b82f6' : '3px solid transparent',
            backgroundColor: activeTab === 'database' ? '#eff6ff' : 'transparent',
            color: activeTab === 'database' ? '#1d4ed8' : '#64748b',
            fontWeight: '700',
            fontSize: '14px',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
          }}
        >
          <Database size={17} color={activeTab === 'database' ? '#1d4ed8' : '#64748b'} />
          Conexões & Banco (PostgreSQL)
          <span style={{ fontSize: '11px', padding: '2px 7px', borderRadius: '10px', backgroundColor: '#ffffff', color: '#1d4ed8', fontWeight: '800' }}>
            {currentUsage}% Pool
          </span>
        </button>

        <button
          type="button"
          data-testid="subtab-alerts"
          onClick={() => setActiveTab('alerts')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 20px',
            borderRadius: '8px 8px 0 0',
            border: 'none',
            borderBottom: activeTab === 'alerts' ? '3px solid #0284c7' : '3px solid transparent',
            backgroundColor: activeTab === 'alerts' ? '#f0f9ff' : 'transparent',
            color: activeTab === 'alerts' ? '#0369a1' : '#64748b',
            fontWeight: '700',
            fontSize: '14px',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
          }}
        >
          <Bell size={17} color={activeTab === 'alerts' ? '#0369a1' : '#64748b'} />
          Configurações de Alertas (Webhook)
          <span style={{ fontSize: '11px', padding: '2px 7px', borderRadius: '10px', backgroundColor: '#ffffff', color: '#0369a1', fontWeight: '800' }}>
            {formSettings.is_alert_enabled ? 'Ativo' : 'Pausado'}
          </span>
        </button>
      </div>

      {/* Conteúdo da Aba 1: Hardware VPS (RAM & CPU) */}
      {activeTab === 'hardware' && (
        <div data-testid="content-tab-hardware">
          <HardwareResourceCards hardware={telemetry?.hardware} settings={formSettings} />
          {/* Card explicativo sobre a VPS */}
          <div style={{ backgroundColor: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '20px' }}>
            <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: '700', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Shield size={16} color="#6366f1" />
              Diretrizes de Infraestrutura do Servidor
            </h4>
            <p style={{ margin: 0, fontSize: '13px', color: '#475569', lineHeight: '1.6' }}>
              Todos os horários de picos acima seguem o <strong>Horário Oficial de Brasília (UTC-3)</strong>. Caso o consumo de memória RAM passe do limite configurado, um alerta será disparado automaticamente para evitar a sobrecarga do servidor por falta de memória (OOM Killer).
            </p>
          </div>
        </div>
      )}

      {/* Conteúdo da Aba 2: Conexões & Banco de Dados (PostgreSQL) */}
      {activeTab === 'database' && (
        <div data-testid="content-tab-database">
          <DatabaseConnectionsTab telemetry={telemetry} formSettings={formSettings} />
        </div>
      )}

      {/* Conteúdo da Aba 3: Configurações & Webhook */}
      {activeTab === 'alerts' && (
        <div data-testid="content-tab-alerts">
          <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Bell size={22} />
              </div>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#1e293b', margin: '0 0 2px 0' }}>
                  Central de Notificações e Webhooks
                </h3>
                <p style={{ fontSize: '13px', color: '#64748b', margin: 0 }}>
                  Ajuste as porcentagens de disparo para Conexões, RAM e CPU, e conecte seu Webhook (Discord, n8n, Slack, WhatsApp).
                </p>
              </div>
            </div>

            <form onSubmit={handleSave}>
              <HardwareSettingsSection formSettings={formSettings} setFormSettings={setFormSettings} />

              {/* Webhook URL Input */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontWeight: '600', fontSize: '14px', color: '#1e293b', marginBottom: '6px' }}>
                  URL do Webhook de Notificação
                </label>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <input
                    type="url"
                    data-testid="input-webhook-url"
                    placeholder="https://discord.com/api/webhooks/... ou webhook do n8n / make"
                    value={formSettings.webhook_url}
                    onChange={(e) => setFormSettings({ ...formSettings, webhook_url: e.target.value })}
                    style={{
                      flex: 1,
                      minWidth: '280px',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '14px',
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleTestWebhook}
                    disabled={testing || !formSettings.webhook_url}
                    data-testid="btn-test-webhook"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '10px 18px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      backgroundColor: '#f1f5f9',
                      color: '#334155',
                      fontWeight: '600',
                      fontSize: '13px',
                      cursor: testing || !formSettings.webhook_url ? 'not-allowed' : 'pointer',
                    }}
                  >
                    <Send size={15} />
                    {testing ? 'Testando...' : 'Testar Webhook'}
                  </button>
                </div>
              </div>

              {/* Notificação de Normalização */}
              <div style={{ marginBottom: '24px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', color: '#475569' }}>
                  <input
                    type="checkbox"
                    data-testid="input-recovery-alert"
                    checked={formSettings.send_recovery_alert}
                    onChange={(e) => setFormSettings({ ...formSettings, send_recovery_alert: e.target.checked })}
                    style={{ width: '16px', height: '16px' }}
                  />
                  Enviar notificação de <strong>Tráfego Normalizado</strong> quando a carga do pool voltar ao padrão.
                </label>
              </div>

              {/* Botão de Salvar */}
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="submit"
                  disabled={saving}
                  data-testid="btn-save-settings"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '12px 24px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    fontWeight: '600',
                    fontSize: '14px',
                    cursor: saving ? 'not-allowed' : 'pointer',
                    boxShadow: '0 4px 6px -1px rgba(37, 99, 235, 0.2)',
                  }}
                >
                  <Save size={16} />
                  {saving ? 'Salvando...' : 'Salvar Configurações'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
