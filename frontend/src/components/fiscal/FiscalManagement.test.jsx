import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import FiscalManagement from './FiscalManagement';
import { ToastProvider } from '../../context/ToastContext';
import * as fiscalApi from './fiscalApi';

const renderWithToast = (ui) => {
  return render(<ToastProvider>{ui}</ToastProvider>);
};

vi.mock('./fiscalApi', () => ({
  fetchInvoices: vi.fn(),
  manuallyIssueInvoice: vi.fn(),
  cancelInvoice: vi.fn(),
  processScheduledInvoices: vi.fn(),
  fetchFiscalSettings: vi.fn(),
  updateFiscalSettings: vi.fn(),
  testFiscalConnection: vi.fn()
}));

const mockInvoicesData = {
  items: [
    {
      id: 1,
      order_id: 101,
      order_code: 'ORD-101',
      provider: 'enotas',
      status: 'scheduled',
      invoice_number: null,
      amount_brl: 497.0,
      scheduled_for: '2026-10-27T15:00:00Z',
      issued_at: null,
      canceled_at: null,
      pdf_url: null,
      buyer_name: 'Carlos Comprador',
      buyer_document: '123.456.789-00',
      buyer_email: 'carlos@teste.com',
      product_name: 'Curso React Pro'
    },
    {
      id: 2,
      order_id: 102,
      order_code: 'ORD-102',
      provider: 'enotas',
      status: 'issued',
      invoice_number: '000123',
      amount_brl: 297.0,
      scheduled_for: '2026-10-15T15:00:00Z',
      issued_at: '2026-10-15T15:05:00Z',
      canceled_at: null,
      pdf_url: 'https://enotas.com/download/pdf/102',
      buyer_name: 'Ana Aluna',
      buyer_document: '987.654.321-99',
      buyer_email: 'ana@teste.com',
      product_name: 'Mentoria Express'
    }
  ],
  total: 2,
  page: 1,
  page_size: 15,
  total_pages: 1,
  kpis: {
    total_issued: 1,
    total_issued_amount_brl: 297.0,
    total_scheduled: 1,
    total_scheduled_amount_brl: 497.0,
    total_canceled: 0,
    total_canceled_amount_brl: 0.0,
    total_error: 0
  }
};

describe('FiscalManagement Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fiscalApi.fetchInvoices.mockResolvedValue(mockInvoicesData);
    fiscalApi.fetchFiscalSettings.mockResolvedValue({
      provider: 'enotas',
      api_key_masked: 'test****3456',
      company_id: 'comp_123456',
      default_warranty_days: 7,
      municipal_service_code: '01.07',
      cnae_code: '8599-6/04',
      service_description: 'Acesso a curso',
      deduct_refunds: true,
      environment: 'production'
    });
  });

  it('renders header, KPI metrics and invoices table correctly', async () => {
    renderWithToast(<FiscalManagement />);

    expect(screen.getByText('Notas Fiscais (eNotas Gateway)')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId('kpi-issued')).toHaveTextContent('1');
      expect(screen.getByTestId('kpi-scheduled')).toHaveTextContent('1');
    });

    expect(screen.getByText('ORD-101')).toBeInTheDocument();
    expect(screen.getByText('Carlos Comprador')).toBeInTheDocument();
    expect(screen.getByText('ORD-102')).toBeInTheDocument();
    expect(screen.getByText('Emitida (#000123)')).toBeInTheDocument();
    expect(screen.getByText('Agendada (Pós-Garantia)')).toBeInTheDocument();
  });

  it('renders PDF download button for issued invoice and Emitir Agora button for scheduled', async () => {
    renderWithToast(<FiscalManagement />);

    await waitFor(() => {
      expect(screen.getByTestId('btn-pdf-2')).toBeInTheDocument();
      expect(screen.getByTestId('btn-issue-now-1')).toBeInTheDocument();
      expect(screen.getByTestId('btn-cancel-1')).toBeInTheDocument();
    });
  });

  it('opens confirmation modal and issues invoice on confirm', async () => {
    fiscalApi.manuallyIssueInvoice.mockResolvedValue({
      success: true,
      message: 'NFS-e emitida com sucesso!'
    });

    renderWithToast(<FiscalManagement />);

    await waitFor(() => {
      expect(screen.getByTestId('btn-issue-now-1')).toBeInTheDocument();
    });

    // Clicar em Emitir Agora abre o popup de confirmação
    fireEvent.click(screen.getByTestId('btn-issue-now-1'));

    expect(screen.getByTestId('issue-confirmation-modal')).toBeInTheDocument();
    expect(screen.getByText('Confirmar Emissão Imediata')).toBeInTheDocument();
    expect(screen.getAllByText('ORD-101').length).toBeGreaterThanOrEqual(2);

    // Cancelar fecha o popup sem emitir
    fireEvent.click(screen.getByTestId('btn-cancel-issue-modal'));
    expect(screen.queryByTestId('issue-confirmation-modal')).not.toBeInTheDocument();
    expect(fiscalApi.manuallyIssueInvoice).not.toHaveBeenCalled();

    // Reabrir e confirmar a emissão
    fireEvent.click(screen.getByTestId('btn-issue-now-1'));
    fireEvent.click(screen.getByTestId('btn-confirm-issue-invoice'));

    await waitFor(() => {
      expect(fiscalApi.manuallyIssueInvoice).toHaveBeenCalledWith(1);
    });
  });

  it('opens confirmation modal and cancels scheduled invoice', async () => {
    fiscalApi.cancelInvoice.mockResolvedValue({
      success: true,
      message: 'Nota fiscal cancelada com sucesso.'
    });

    renderWithToast(<FiscalManagement />);

    await waitFor(() => {
      expect(screen.getByTestId('btn-cancel-1')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('btn-cancel-1'));

    expect(screen.getByTestId('cancel-confirmation-modal')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Confirmar Cancelamento' })).toBeInTheDocument();

    const confirmBtn = screen.getByTestId('btn-confirm-cancel-invoice');
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(fiscalApi.cancelInvoice).toHaveBeenCalledWith(1);
    });
  });

  it('triggers processScheduledInvoices when clicking Processar Agendadas Agora', async () => {
    fiscalApi.processScheduledInvoices.mockResolvedValue({
      success: true,
      message: '2 notas agendadas pós-garantia processadas.'
    });

    renderWithToast(<FiscalManagement />);

    const batchBtn = screen.getByTestId('btn-process-scheduled');
    fireEvent.click(batchBtn);

    await waitFor(() => {
      expect(fiscalApi.processScheduledInvoices).toHaveBeenCalled();
    });
  });

  it('opens eNotas settings modal when clicking Configurações eNotas', async () => {
    renderWithToast(<FiscalManagement />);

    const settingsBtn = screen.getByTestId('btn-open-fiscal-settings');
    fireEvent.click(settingsBtn);

    await waitFor(() => {
      expect(screen.getByTestId('fiscal-settings-modal')).toBeInTheDocument();
      expect(screen.getByText('Configurações eNotas Gateway')).toBeInTheDocument();
    });
  });
});
