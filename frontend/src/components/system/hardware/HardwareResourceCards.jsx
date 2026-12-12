import React from 'react';
import { Cpu, HardDrive, Zap, CheckCircle, AlertTriangle } from 'lucide-react';
import { formatBrasiliaDate } from '../databasePoolApi';

export default function HardwareResourceCards({ hardware, settings }) {
  const ram = hardware?.ram || {
    total_gb: 8.0,
    used_gb: 0.0,
    available_gb: 8.0,
    usage_percent: 0.0,
    container_used_mb: 0.0,
  };
  const cpu = hardware?.cpu || {
    cores: 2,
    usage_percent: 0.0,
  };
  const peakToday = hardware?.peak_today || {
    ram_percent: 0.0,
    ram_used_gb: 0.0,
    ram_recorded_at: 'Aguardando picos',
    cpu_percent: 0.0,
    cpu_recorded_at: 'Aguardando picos',
  };

  const ramThreshold = settings?.ram_alert_threshold_percent ?? 80;
  const cpuThreshold = settings?.cpu_alert_threshold_percent ?? 85;

  const isRamWarning = ram.usage_percent >= ramThreshold;
  const isCpuWarning = cpu.usage_percent >= cpuThreshold;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', marginBottom: '28px' }}>
      {/* Card 1: Memória RAM da VPS */}
      <div style={{ backgroundColor: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <span style={{ fontSize: '13px', fontWeight: '600', color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <HardDrive size={16} color="#6366f1" />
            Memória RAM (VPS)
          </span>
          <span
            data-testid="badge-ram-status"
            style={{
              fontSize: '12px',
              fontWeight: '600',
              padding: '4px 10px',
              borderRadius: '20px',
              backgroundColor: isRamWarning ? '#fef2f2' : '#f0fdf4',
              color: isRamWarning ? '#dc2626' : '#16a34a',
            }}
          >
            {isRamWarning ? '⚠️ Saturação / Atenção' : '🟢 Saudável'}
          </span>
        </div>
        <div style={{ fontSize: '28px', fontWeight: '800', color: '#0f172a', marginBottom: '8px' }}>
          {ram.used_gb} GB <span style={{ fontSize: '16px', fontWeight: '500', color: '#64748b' }}>/ {ram.total_gb} GB</span>
          <span style={{ fontSize: '16px', fontWeight: '700', marginLeft: '12px', color: isRamWarning ? '#dc2626' : '#4f46e5' }}>
            ({ram.usage_percent}%)
          </span>
        </div>
        {/* Progress bar */}
        <div style={{ width: '100%', height: '8px', backgroundColor: '#f1f5f9', borderRadius: '4px', overflow: 'hidden' }}>
          <div
            style={{
              width: `${Math.min(ram.usage_percent, 100)}%`,
              height: '100%',
              backgroundColor: isRamWarning ? '#ef4444' : '#6366f1',
              borderRadius: '4px',
              transition: 'width 0.3s ease',
            }}
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#64748b', marginTop: '10px' }}>
          <span>Resta livre: <strong>{ram.available_gb} GB</strong></span>
          <span>Contêiner API: <strong>{ram.container_used_mb} MB</strong></span>
        </div>
      </div>

      {/* Card 2: Processador (CPU) */}
      <div style={{ backgroundColor: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <span style={{ fontSize: '13px', fontWeight: '600', color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Cpu size={16} color="#0284c7" />
            Processamento (CPU)
          </span>
          <span
            data-testid="badge-cpu-status"
            style={{
              fontSize: '12px',
              fontWeight: '600',
              padding: '4px 10px',
              borderRadius: '20px',
              backgroundColor: isCpuWarning ? '#fff7ed' : '#f0fdf4',
              color: isCpuWarning ? '#ea580c' : '#16a34a',
            }}
          >
            {isCpuWarning ? '⚠️ Sobrecarga' : '🟢 Normal'}
          </span>
        </div>
        <div style={{ fontSize: '28px', fontWeight: '800', color: '#0f172a', marginBottom: '8px' }}>
          {cpu.usage_percent}% <span style={{ fontSize: '15px', fontWeight: '500', color: '#64748b' }}>({cpu.cores} vCPUs disponíveis)</span>
        </div>
        {/* Progress bar */}
        <div style={{ width: '100%', height: '8px', backgroundColor: '#f1f5f9', borderRadius: '4px', overflow: 'hidden' }}>
          <div
            style={{
              width: `${Math.min(cpu.usage_percent, 100)}%`,
              height: '100%',
              backgroundColor: isCpuWarning ? '#f97316' : '#0284c7',
              borderRadius: '4px',
              transition: 'width 0.3s ease',
            }}
          />
        </div>
        <p style={{ fontSize: '12px', color: '#64748b', marginTop: '10px', marginBottom: 0 }}>
          Alerta dispara quando o uso sustentado passar de <strong>{cpuThreshold}%</strong>.
        </p>
      </div>

      {/* Card 3: Picos de Hardware do Dia */}
      <div style={{ backgroundColor: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <span style={{ fontSize: '13px', fontWeight: '600', color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Zap size={16} color="#eab308" />
            Maiores Picos de Hardware (24h)
          </span>
          <span style={{ fontSize: '11px', fontWeight: '600', padding: '3px 8px', borderRadius: '12px', backgroundColor: '#fef9c3', color: '#854d0e' }}>
            Hoje
          </span>
        </div>
        <div style={{ fontSize: '13px', color: '#334155', lineHeight: '1.7' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: '6px' }}>
            <span>Pico Máximo de RAM:</span>
            <strong style={{ color: peakToday.ram_percent >= ramThreshold ? '#ef4444' : '#1e293b' }}>
              {peakToday.ram_percent}% ({peakToday.ram_used_gb} GB)
            </strong>
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '6px' }}>
            Registrado em: {formatBrasiliaDate(peakToday.ram_recorded_at)} (Horário de Brasília)
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: '6px' }}>
            <span>Pico Máximo de CPU:</span>
            <strong style={{ color: peakToday.cpu_percent >= cpuThreshold ? '#f97316' : '#1e293b' }}>
              {peakToday.cpu_percent}%
            </strong>
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8' }}>
            Registrado em: {formatBrasiliaDate(peakToday.cpu_recorded_at)} (Horário de Brasília)
          </div>
        </div>
      </div>
    </div>
  );
}
