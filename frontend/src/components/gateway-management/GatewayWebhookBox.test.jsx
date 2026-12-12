import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import GatewayWebhookBox from './GatewayWebhookBox';
import { ToastProvider } from '../../context/ToastContext';

describe('GatewayWebhookBox Component', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const renderComponent = (props) => {
    return render(
      <ToastProvider>
        <GatewayWebhookBox {...props} />
      </ToastProvider>
    );
  };

  it('renders webhook box with label, url and instructions tip', () => {
    renderComponent({
      gatewayName: 'asaas',
      path: '/api/v1/webhooks/asaas',
      label: 'URL do Webhook Asaas',
      tip: 'Cadastre no Asaas em Menu > Configurações > Integrações > Webhooks',
    });

    expect(screen.getByTestId('webhook-box-asaas')).toBeInTheDocument();
    expect(screen.getByText('URL do Webhook Asaas')).toBeInTheDocument();
    const urlElements = screen.getAllByText(/\/api\/v1\/webhooks\/asaas/);
    expect(urlElements.length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Cadastre no Asaas/)).toBeInTheDocument();
  });

  it('copies webhook url to clipboard and shows feedback', async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, {
      clipboard: {
        writeText: writeTextMock,
      },
    });

    renderComponent({
      gatewayName: 'pagarme',
      path: '/api/v1/webhooks/pagarme',
      label: 'URL do Webhook Pagar.me',
      tip: 'Configurar no Pagar.me',
    });

    const copyBtn = screen.getByTestId('copy-webhook-pagarme-btn');
    expect(copyBtn).toHaveTextContent('Copiar URL');

    await act(async () => {
      fireEvent.click(copyBtn);
    });

    expect(writeTextMock).toHaveBeenCalledWith(expect.stringContaining('/api/v1/webhooks/pagarme'));
    expect(screen.getByText('Copiado!')).toBeInTheDocument();
  });
});
