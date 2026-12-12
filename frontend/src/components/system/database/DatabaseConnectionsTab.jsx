import React from 'react';
import { Activity, Clock, ShieldCheck, AlertTriangle } from 'lucide-react';
import { formatBrasiliaDate } from '../databasePoolApi';

export default function DatabaseConnectionsTab({ telemetry, formSettings }) {
  const current = telemetry?.current || {};
  const peakToday = telemetry?.peakToday || telemetry?.peak_today || {};
  const threshold = formSettings?.alert_threshold_percent ?? 60;
  const isCurrentWarning = (current.usage_percent ?? 0) >= threshold;
  const isPeakWarning = (peakToday.usage_percent ?? 0) >= threshold;
  const totalCapacity = current.total_capacity || ((current.pool_size || 20) + (current.max_overflow || 30));

  return (
    <div data-testid="database-connections-tab-content">
      {/* 3 Metric Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', marginBottom: '28px' }}>
        {/* Card 1: Uso Atual */}
        <div style={{ backgroundColor: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <span style={{ fontSize: '13px', fontWeight: '600', color: '#64748b' }}>Conexões em Uso Agora</span>
            <span
              data-testid="badge-current-status"
              style={{
                fontSize: '12px',
                fontWeight: '600',
                padding: '4px 10px',
                borderRadius: '20px',
                backgroundColor: isCurrentWarning ? '#fef2f2' : '#f0fdf4',
                color: isCurrentWarning ? '#dc2626' : '#16a34a',
              }}
            >
              {isCurrentWarning ? '⚠️ Atenção / Alerta' : '🟢 Saudável'}
            </span>
          </div>
          <div style={{ fontSize: '28px', fontWeight: '800', color: '#0f172a', marginBottom: '8px' }}>
            {current.checked_out ?? 0}{' '}
            <span style={{ fontSize: '16px', fontWeight: '500', color: '#64748b' }}>
              / {totalCapacity}
            </span>
            <span style={{ fontSize: '16px', fontWeight: '700', marginLeft: '12px', color: isCurrentWarning ? '#dc2626' : '#2563eb' }}>
              ({current.usage_percent ?? 0}%)
            </span>
          </div>
          <div style={{ width: '100%', height: '8px', backgroundColor: '#f1f5f9', borderRadius: '4px', overflow: 'hidden' }}>
            <div
              style={{
                width: `${Math.min(current.usage_percent ?? 0, 100)}%`,
                height: '100%',
                backgroundColor: isCurrentWarning ? '#ef4444' : '#3b82f6',
                borderRadius: '4px',
                transition: 'width 0.3s ease',
              }}
            />
          </div>
          <p style={{ fontSize: '12px', color: '#64748b', marginTop: '10px', marginBottom: 0 }}>
            {current.checked_in ?? 0} conexões ociosas prontas no pool.
          </p>
        </div>

        {/* Card 2: Maior Pico de Hoje */}
        <div style={{ backgroundColor: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <span style={{ fontSize: '13px', fontWeight: '600', color: '#64748b' }}>Maior Pico Registrado Hoje</span>
            <span
              data-testid="badge-peak-status"
              style={{
                fontSize: '12px',
                fontWeight: '600',
                padding: '4px 10px',
                borderRadius: '20px',
                backgroundColor: isPeakWarning ? '#fff7ed' : '#f0fdf4',
                color: isPeakWarning ? '#ea580c' : '#16a34a',
              }}
            >
              {isPeakWarning ? '⚠️ Pico Elevado' : '✅ Pico Seguro'}
            </span>
          </div>
          <div style={{ fontSize: '28px', fontWeight: '800', color: '#0f172a', marginBottom: '8px' }}>
            {peakToday.connections ?? 0}{' '}
            <span style={{ fontSize: '16px', fontWeight: '500', color: '#64748b' }}>
              / {totalCapacity}
            </span>
            <span style={{ fontSize: '16px', fontWeight: '700', marginLeft: '12px', color: isPeakWarning ? '#ea580c' : '#16a34a' }}>
              ({peakToday.usage_percent ?? 0}%)
            </span>
          </div>
          <div style={{ width: '100%', height: '8px', backgroundColor: '#f1f5f9', borderRadius: '4px', overflow: 'hidden' }}>
            <div
              style={{
                width: `${Math.min(peakToday.usage_percent ?? 0, 100)}%`,
                height: '100%',
                backgroundColor: isPeakWarning ? '#f97316' : '#10b981',
                borderRadius: '4px',
                transition: 'width 0.3s ease',
              }}
            />
          </div>
          <p style={{ fontSize: '12px', color: '#64748b', marginTop: '10px', marginBottom: 0 }}>
            Horário do pico:{' '}
            <strong>
              {formatBrasiliaDate(peakToday.recorded_at)} (Horário de Brasília)
            </strong>
          </p>
        </div>

        {/* Card 3: Limites do Servidor (VPS) */}
        <div style={{ backgroundColor: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <span style={{ fontSize: '13px', fontWeight: '600', color: '#64748b' }}>Capacidade do Servidor</span>
          </div>
          <div style={{ fontSize: '28px', fontWeight: '800', color: '#0f172a', marginBottom: '6px' }}>
            {totalCapacity} <span style={{ fontSize: '14px', fontWeight: '500', color: '#64748b' }}>conexões simultâneas máx</span>
          </div>
          <div style={{ fontSize: '13px', color: '#475569', marginTop: '8px', lineHeight: '1.5' }}>
            <div>• Pool Base: <strong>{current.pool_size ?? 20}</strong> conexões abertas</div>
            <div>• Overflow Reserva: <strong>+{current.max_overflow ?? 30}</strong> conexões temporárias</div>
          </div>
        </div>
      </div>

      {/* Histórico 24 Horas */}
      {telemetry?.history_24h && telemetry.history_24h.length > 0 ? (
        <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#1e293b', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Clock size={18} color="#3b82f6" />
              Histórico de Picos por Hora (Horário de Brasília)
            </h3>
            <span style={{ fontSize: '12px', color: '#64748b' }}>
              Últimas 24 Horas
            </span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#64748b' }}>
                  <th style={{ padding: '10px 12px' }}>Período / Hora (Brasília)</th>
                  <th style={{ padding: '10px 12px' }}>Pico de Conexões</th>
                  <th style={{ padding: '10px 12px' }}>Ocupação (%)</th>
                  <th style={{ padding: '10px 12px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {telemetry.history_24h.map((item, idx) => {
                  const isWarn = item.peak_percent >= threshold;
                  return (
                    <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '10px 12px', fontWeight: '500' }}>
                        {formatBrasiliaDate(item.hour)}
                      </td>
                      <td style={{ padding: '10px 12px' }}>{item.peak_connections} ativas</td>
                      <td style={{ padding: '10px 12px', fontWeight: '600', color: isWarn ? '#ef4444' : '#2563eb' }}>
                        {item.peak_percent}%
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: '600',
                            padding: '3px 8px',
                            borderRadius: '12px',
                            backgroundColor: isWarn ? '#fef2f2' : '#f0fdf4',
                            color: isWarn ? '#dc2626' : '#16a34a',
                          }}
                        >
                          {isWarn ? 'Alerta' : 'Normal'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '32px', textAlign: 'center', color: '#64748b' }}>
          <Clock size={28} style={{ margin: '0 auto 8px', color: '#94a3b8' }} />
          <p style={{ margin: 0, fontSize: '14px', fontWeight: '500' }}>
            Nenhum histórico de pico registrado nas últimas 24 horas ainda.
          </p>
        </div>
      )}
    </div>
  );
}
