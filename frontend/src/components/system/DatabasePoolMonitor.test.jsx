import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import DatabasePoolMonitor from './DatabasePoolMonitor';
import * as api from './databasePoolApi';

const mockTelemetryData = {
  current: {
    is_supported: true,
    pool_size: 20,
    max_overflow: 30,
    total_capacity: 50,
    checked_out: 4,
    checked_in: 16,
    overflow: 0,
    usage_percent: 8.0,
    status: 'normal',
  },
  peak_today: {
    connections: 12,
    usage_percent: 24.0,
    recorded_at: '22/10/2026 14:30:00',
    status: 'warning',
  },
  history_24h: [
    {
      hour: '22/10/2026 14:00',
      peak_connections: 12,
      peak_percent: 24.0,
      timestamp: '14:30:00',
    },
  ],
  hardware: {
    ram: {
      total_gb: 8.0,
      used_gb: 3.2,
      available_gb: 4.8,
      usage_percent: 40.0,
      container_used_mb: 280.0,
    },
    cpu: {
      cores: 2,
      usage_percent: 25.0,
    },
    peak_today: {
      ram_percent: 55.0,
      ram_used_gb: 4.4,
      ram_recorded_at: '22/10/2026 14:00:00',
      cpu_percent: 60.0,
      cpu_recorded_at: '22/10/2026 14:00:00',
    },
  },
  settings: {
    alert_threshold_percent: 60,
    webhook_url: 'https://webhook.site/my-alert',
    is_alert_enabled: true,
    cooldown_minutes: 15,
    send_recovery_alert: true,
    ram_alert_threshold_percent: 80,
    cpu_alert_threshold_percent: 85,
    is_resource_alert_enabled: true,
    last_alert_sent_at: null,
    last_alert_status: 'normal',
  },
};

describe('DatabasePoolMonitor Component with Subtabs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(api, 'fetchDatabasePoolTelemetryApi').mockResolvedValue(mockTelemetryData);
    vi.spyOn(api, 'updateDatabasePoolSettingsApi').mockResolvedValue({
      message: 'Configurações de alerta salvas com sucesso!',
      settings: mockTelemetryData.settings,
    });
    vi.spyOn(api, 'testDatabasePoolWebhookApi').mockResolvedValue({
      success: true,
      message: 'Webhook de teste disparado com sucesso!',
    });
  });

  it('renders loading state then displays subtabs and default hardware tab', async () => {
    render(<DatabasePoolMonitor />);

    expect(screen.getByText(/Conectando ao monitor de infraestrutura/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/Infraestrutura & Recursos do Servidor/i)).toBeInTheDocument();
    });

    // Subtabs bar present
    expect(screen.getByTestId('subtab-hardware')).toBeInTheDocument();
    expect(screen.getByTestId('subtab-database')).toBeInTheDocument();
    expect(screen.getByTestId('subtab-alerts')).toBeInTheDocument();

    // Default tab is hardware
    expect(screen.getByTestId('content-tab-hardware')).toBeInTheDocument();
    expect(screen.getByText(/Memória RAM \(VPS\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Processamento \(CPU\)/i)).toBeInTheDocument();
    expect(screen.getByTestId('badge-ram-status')).toHaveTextContent(/Saudável/i);
    expect(screen.getByTestId('badge-cpu-status')).toHaveTextContent(/Normal/i);
  });

  it('navigates to Database tab and displays connections metrics in Brasilia time', async () => {
    render(<DatabasePoolMonitor />);

    await waitFor(() => {
      expect(screen.getByTestId('subtab-database')).toBeInTheDocument();
    });

    // Click on Database tab
    fireEvent.click(screen.getByTestId('subtab-database'));

    expect(screen.getByTestId('content-tab-database')).toBeInTheDocument();
    expect(screen.getByText(/Conexões em Uso Agora/i)).toBeInTheDocument();
    expect(screen.getByText(/Maior Pico Registrado Hoje/i)).toBeInTheDocument();
    expect(screen.getByText(/Capacidade do Servidor/i)).toBeInTheDocument();

    // Check values and Brasilia time
    expect(screen.getByTestId('badge-current-status')).toHaveTextContent(/Saudável/i);
    expect(screen.getAllByText(/Horário de Brasília/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Histórico de Picos por Hora/i)).toBeInTheDocument();
  });

  it('navigates to Alerts tab and allows configuring sliders and saving settings', async () => {
    render(<DatabasePoolMonitor />);

    await waitFor(() => {
      expect(screen.getByTestId('subtab-alerts')).toBeInTheDocument();
    });

    // Click on Alerts tab
    fireEvent.click(screen.getByTestId('subtab-alerts'));

    expect(screen.getByTestId('content-tab-alerts')).toBeInTheDocument();
    expect(screen.getByTestId('input-alert-threshold')).toBeInTheDocument();
    expect(screen.getByTestId('input-ram-threshold')).toBeInTheDocument();
    expect(screen.getByTestId('input-cpu-threshold')).toBeInTheDocument();

    // Change thresholds
    const thresholdInput = screen.getByTestId('input-alert-threshold');
    fireEvent.change(thresholdInput, { target: { value: '75' } });
    expect(screen.getByTestId('value-pool-threshold')).toHaveTextContent('75%');

    const ramInput = screen.getByTestId('input-ram-threshold');
    fireEvent.change(ramInput, { target: { value: '85' } });
    expect(screen.getByTestId('value-ram-threshold')).toHaveTextContent('85%');

    // Save
    const saveButton = screen.getByTestId('btn-save-settings');
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(api.updateDatabasePoolSettingsApi).toHaveBeenCalledWith(
        expect.objectContaining({
          alert_threshold_percent: 75,
          ram_alert_threshold_percent: 85,
          webhook_url: 'https://webhook.site/my-alert',
        })
      );
      expect(screen.getByTestId('telemetry-toast-feedback')).toHaveTextContent(/salvas com sucesso/i);
    });
  });

  it('dispatches test webhook when clicking Testar Webhook on alerts tab', async () => {
    render(<DatabasePoolMonitor />);

    await waitFor(() => {
      expect(screen.getByTestId('subtab-alerts')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('subtab-alerts'));

    const testButton = screen.getByTestId('btn-test-webhook');
    fireEvent.click(testButton);

    await waitFor(() => {
      expect(api.testDatabasePoolWebhookApi).toHaveBeenCalledWith('https://webhook.site/my-alert');
      expect(screen.getByTestId('telemetry-toast-feedback')).toHaveTextContent(/disparado com sucesso/i);
    });
  });

  it('reloads telemetry on clicking refresh button', async () => {
    render(<DatabasePoolMonitor />);

    await waitFor(() => {
      expect(screen.getByTestId('btn-refresh-telemetry')).toBeInTheDocument();
    });

    const refreshButton = screen.getByTestId('btn-refresh-telemetry');
    fireEvent.click(refreshButton);

    await waitFor(() => {
      expect(api.fetchDatabasePoolTelemetryApi).toHaveBeenCalledTimes(2);
    });
  });
});
