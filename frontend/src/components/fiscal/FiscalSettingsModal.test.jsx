import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import FiscalSettingsModal from './FiscalSettingsModal';
import * as fiscalApi from './fiscalApi';

vi.mock('./fiscalApi', () => ({
  fetchFiscalSettings: vi.fn(),
  updateFiscalSettings: vi.fn(),
  testFiscalConnection: vi.fn()
}));

const mockSettings = {
  provider: 'enotas',
  api_key_masked: 'test****3456',
  company_id: 'comp_123456',
  enable_auto_emission: true,
  default_warranty_days: 7,
  municipal_service_code: '01.07',
  cnae_code: '8599-6/04',
  service_description: 'Acesso a curso e treinamento online',
  deduct_refunds: true,
  environment: 'production'
};

describe('FiscalSettingsModal Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fiscalApi.fetchFiscalSettings.mockResolvedValue(mockSettings);
  });

  it('does not render when isOpen is false', () => {
    render(<FiscalSettingsModal isOpen={false} onClose={vi.fn()} onSaved={vi.fn()} />);
    expect(screen.queryByTestId('fiscal-settings-modal')).not.toBeInTheDocument();
  });

  it('renders settings fields and masked key when isOpen is true', async () => {
    render(<FiscalSettingsModal isOpen={true} onClose={vi.fn()} onSaved={vi.fn()} />);

    expect(screen.getByTestId('fiscal-settings-modal')).toBeInTheDocument();
    expect(screen.getByText('Configurações eNotas Gateway')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByPlaceholderText('Chave ativa: test****3456')).toBeInTheDocument();
      expect(screen.getByDisplayValue('comp_123456')).toBeInTheDocument();
      expect(screen.getByDisplayValue('01.07')).toBeInTheDocument();
    }, { timeout: 4000 });
  });

  it('triggers test connection when clicking Testar Conexão', async () => {
    fiscalApi.testFiscalConnection.mockResolvedValue({
      success: true,
      message: 'Conexão validada com sucesso!'
    });

    render(<FiscalSettingsModal isOpen={true} onClose={vi.fn()} onSaved={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('comp_123456')).toBeInTheDocument();
    }, { timeout: 4000 });

    const testBtn = screen.getByText('Testar Conexão');
    fireEvent.click(testBtn);

    await waitFor(() => {
      expect(fiscalApi.testFiscalConnection).toHaveBeenCalled();
      expect(screen.getByText('Conexão validada com sucesso!')).toBeInTheDocument();
    }, { timeout: 4000 });
  });

  it('saves settings and triggers onSaved callback', async () => {
    const onSaved = vi.fn();
    const onClose = vi.fn();
    fiscalApi.updateFiscalSettings.mockResolvedValue({ ...mockSettings, default_warranty_days: 15 });

    const { unmount } = render(<FiscalSettingsModal isOpen={true} onClose={onClose} onSaved={onSaved} />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('comp_123456')).toBeInTheDocument();
    }, { timeout: 4000 });

    const saveBtn = screen.getByText('Salvar Configurações');
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(fiscalApi.updateFiscalSettings).toHaveBeenCalled();
      expect(onSaved).toHaveBeenCalled();
    }, { timeout: 4000 });
    unmount();
  });

  it('keeps inputs empty when backend returns empty/null values', async () => {
    fiscalApi.fetchFiscalSettings.mockResolvedValue({
      provider: 'enotas',
      api_key_masked: null,
      company_id: null,
      enable_auto_emission: true,
      default_warranty_days: null,
      municipal_service_code: null,
      cnae_code: null,
      service_description: null,
      deduct_refunds: true,
      environment: 'production'
    });

    const { unmount } = render(<FiscalSettingsModal isOpen={true} onClose={vi.fn()} onSaved={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText('Cole aqui sua API Key do eNotas')).toHaveValue('');
      expect(screen.getByPlaceholderText('Ex: 507f1f77bcf86cd799439011')).toHaveValue('');
      expect(screen.getByPlaceholderText('Ex: 01.07 ou 1.07')).toHaveValue('');
      expect(screen.getByPlaceholderText('Ex: 8599-6/04')).toHaveValue('');
      expect(screen.getByPlaceholderText('Ex: Acesso a curso e treinamento online')).toHaveValue('');
    }, { timeout: 4000 });
    unmount();
  });

  it('toggles eNotas API key visibility between password and text', async () => {
    render(<FiscalSettingsModal isOpen={true} onClose={vi.fn()} onSaved={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByTestId('input-enotas-api-key')).toBeInTheDocument();
    }, { timeout: 4000 });

    const apiKeyInput = screen.getByTestId('input-enotas-api-key');
    const toggleBtn = screen.getByTestId('toggle-enotas-api-key');

    expect(apiKeyInput).toHaveAttribute('type', 'password');

    fireEvent.click(toggleBtn);
    expect(apiKeyInput).toHaveAttribute('type', 'text');

    fireEvent.click(toggleBtn);
    expect(apiKeyInput).toHaveAttribute('type', 'password');
  });
});
