import React from 'react';
import { Database, HardDrive, Cpu, ShieldAlert } from 'lucide-react';

export default function HardwareSettingsSection({ formSettings, setFormSettings }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '20px' }}>
      {/* 1. Alerta de Pool do Banco */}
      <div style={{ padding: '16px', borderRadius: '10px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: '600', fontSize: '14px', color: '#1e293b' }}>
            <input
              type="checkbox"
              data-testid="input-alert-enabled"
              checked={formSettings.is_alert_enabled}
              onChange={(e) => setFormSettings({ ...formSettings, is_alert_enabled: e.target.checked })}
              style={{ width: '18px', height: '18px' }}
            />
            Alerta Pool Banco
          </label>
          <span data-testid="value-pool-threshold" style={{ color: '#2563eb', fontWeight: '700', fontSize: '14px' }}>{formSettings.alert_threshold_percent}%</span>
        </div>
        <input
          type="range"
          min="20"
          max="95"
          step="5"
          data-testid="input-alert-threshold"
          value={formSettings.alert_threshold_percent}
          onChange={(e) => setFormSettings({ ...formSettings, alert_threshold_percent: parseInt(e.target.value, 10) })}
          style={{ width: '100%', cursor: 'pointer' }}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#94a3b8', marginTop: '4px' }}>
          <span>20% (Sensível)</span>
          <span>60% (Recomendado)</span>
          <span>95% (Crítico)</span>
        </div>
      </div>

      {/* 2. Alerta de Memória RAM */}
      <div style={{ padding: '16px', borderRadius: '10px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: '600', fontSize: '14px', color: '#1e293b' }}>
            <input
              type="checkbox"
              data-testid="input-resource-alert-enabled"
              checked={formSettings.is_resource_alert_enabled}
              onChange={(e) => setFormSettings({ ...formSettings, is_resource_alert_enabled: e.target.checked })}
              style={{ width: '18px', height: '18px' }}
            />
            Alerta de RAM (VPS)
          </label>
          <span data-testid="value-ram-threshold" style={{ color: '#6366f1', fontWeight: '700', fontSize: '14px' }}>{formSettings.ram_alert_threshold_percent}%</span>
        </div>
        <input
          type="range"
          min="50"
          max="95"
          step="5"
          data-testid="input-ram-threshold"
          value={formSettings.ram_alert_threshold_percent}
          onChange={(e) => setFormSettings({ ...formSettings, ram_alert_threshold_percent: parseInt(e.target.value, 10) })}
          style={{ width: '100%', cursor: 'pointer' }}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#94a3b8', marginTop: '4px' }}>
          <span>50%</span>
          <span>80% (Recomendado)</span>
          <span>95% (Risco OOM)</span>
        </div>
      </div>

      {/* 3. Alerta de CPU */}
      <div style={{ padding: '16px', borderRadius: '10px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '600', fontSize: '14px', color: '#1e293b' }}>
            <Cpu size={16} color="#0284c7" />
            Alerta de CPU
          </label>
          <span style={{ color: '#0284c7', fontWeight: '700', fontSize: '14px' }}>{formSettings.cpu_alert_threshold_percent}%</span>
        </div>
        <input
          type="range"
          min="50"
          max="95"
          step="5"
          data-testid="input-cpu-threshold"
          value={formSettings.cpu_alert_threshold_percent}
          onChange={(e) => setFormSettings({ ...formSettings, cpu_alert_threshold_percent: parseInt(e.target.value, 10) })}
          style={{ width: '100%', cursor: 'pointer' }}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#94a3b8', marginTop: '4px' }}>
          <span>50%</span>
          <span>85% (Recomendado)</span>
          <span>95% (Gargalo)</span>
        </div>
      </div>

      {/* 4. Cooldown Anti-Spam */}
      <div style={{ padding: '16px', borderRadius: '10px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
        <label style={{ display: 'block', fontWeight: '600', fontSize: '14px', color: '#1e293b', marginBottom: '6px' }}>
          Intervalo Anti-Spam (Cooldown)
        </label>
        <select
          data-testid="select-cooldown"
          value={formSettings.cooldown_minutes}
          onChange={(e) => setFormSettings({ ...formSettings, cooldown_minutes: parseInt(e.target.value, 10) })}
          style={{
            width: '100%',
            padding: '8px 12px',
            borderRadius: '6px',
            border: '1px solid #cbd5e1',
            backgroundColor: '#ffffff',
            fontSize: '13px',
          }}
        >
          <option value={5}>5 minutos (Ambientes de teste)</option>
          <option value={15}>15 minutos (Recomendado para produção)</option>
          <option value={30}>30 minutos</option>
          <option value={60}>60 minutos (1 hora)</option>
        </select>
        <p style={{ fontSize: '12px', color: '#64748b', marginTop: '6px', marginBottom: 0 }}>
          Evita flood de alertas caso a alta carga persista por muito tempo.
        </p>
      </div>
    </div>
  );
}
