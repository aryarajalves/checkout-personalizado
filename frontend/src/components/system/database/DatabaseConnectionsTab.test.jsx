import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import DatabaseConnectionsTab from './DatabaseConnectionsTab';

const mockTelemetry = {
  current: {
    pool_size: 20,
    max_overflow: 30,
    total_capacity: 50,
    checked_out: 10,
    checked_in: 10,
    usage_percent: 20.0,
    status: 'normal',
  },
  peak_today: {
    connections: 25,
    usage_percent: 50.0,
    recorded_at: '22/10/2026 10:15:30',
    status: 'normal',
  },
  history_24h: [
    {
      hour: '22/10/2026 10:00',
      peak_connections: 25,
      peak_percent: 50.0,
      timestamp: '10:15:30',
    },
  ],
};

describe('DatabaseConnectionsTab Component', () => {
  it('renders connections cards and calculates capacity against total 50 connections', () => {
    render(<DatabaseConnectionsTab telemetry={mockTelemetry} formSettings={{ alert_threshold_percent: 60 }} />);

    expect(screen.getByText(/Conexões em Uso Agora/i)).toBeInTheDocument();
    expect(screen.getByText(/Maior Pico Registrado Hoje/i)).toBeInTheDocument();
    expect(screen.getByText(/Capacidade do Servidor/i)).toBeInTheDocument();

    // Checked out / Total capacity (50)
    expect(screen.getAllByText(/\/ 50/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/conexões ociosas prontas no pool/i)).toBeInTheDocument();

    // Peak today and Brasilia time
    expect(screen.getByText(/22\/10\/2026 10:15:30/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Horário de Brasília/i).length).toBeGreaterThan(0);

    // Hourly history
    expect(screen.getByText(/Histórico de Picos por Hora/i)).toBeInTheDocument();
    expect(screen.getByText(/22\/10\/2026 10:00/i)).toBeInTheDocument();
  });

  it('renders empty history message when history_24h is empty', () => {
    const emptyHistoryTelemetry = {
      ...mockTelemetry,
      history_24h: [],
    };

    render(<DatabaseConnectionsTab telemetry={emptyHistoryTelemetry} formSettings={{ alert_threshold_percent: 60 }} />);

    expect(screen.getByText(/Nenhum histórico de pico registrado nas últimas 24 horas ainda/i)).toBeInTheDocument();
  });
});
