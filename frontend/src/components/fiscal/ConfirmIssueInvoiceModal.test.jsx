import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ConfirmIssueInvoiceModal from './ConfirmIssueInvoiceModal';

describe('ConfirmIssueInvoiceModal Component', () => {
  const mockInvoice = {
    id: 1,
    order_code: 'ORD-20261021-14A0C8',
    buyer_name: 'Aryaraj Alves Fernandes',
    amount_brl: 19.90,
    product_name: 'produto jordão',
  };

  it('não renderiza quando isOpen é false', () => {
    const { container } = render(
      <ConfirmIssueInvoiceModal
        isOpen={false}
        invoice={mockInvoice}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renderiza o popup centralizado com dados do pedido e comprador', () => {
    render(
      <ConfirmIssueInvoiceModal
        isOpen={true}
        invoice={mockInvoice}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    expect(screen.getByTestId('issue-confirmation-modal')).toBeInTheDocument();
    expect(screen.getByTestId('issue-confirmation-modal-content')).toBeInTheDocument();
    expect(screen.getByText('Confirmar Emissão Imediata')).toBeInTheDocument();
    expect(screen.getByText('ORD-20261021-14A0C8')).toBeInTheDocument();
    expect(screen.getByText('Aryaraj Alves Fernandes')).toBeInTheDocument();
    expect(screen.getByText('R$ 19,90')).toBeInTheDocument();
    expect(screen.getByText('produto jordão')).toBeInTheDocument();
  });

  it('chama onCancel ao clicar no botão Voltar', () => {
    const onCancelMock = vi.fn();
    render(
      <ConfirmIssueInvoiceModal
        isOpen={true}
        invoice={mockInvoice}
        onConfirm={vi.fn()}
        onCancel={onCancelMock}
      />
    );

    const cancelBtn = screen.getByTestId('btn-cancel-issue-modal');
    fireEvent.click(cancelBtn);

    expect(onCancelMock).toHaveBeenCalledTimes(1);
  });

  it('chama onConfirm passando o invoice ao clicar em Sim, Emitir Agora', () => {
    const onConfirmMock = vi.fn();
    render(
      <ConfirmIssueInvoiceModal
        isOpen={true}
        invoice={mockInvoice}
        onConfirm={onConfirmMock}
        onCancel={vi.fn()}
      />
    );

    const confirmBtn = screen.getByTestId('btn-confirm-issue-invoice');
    fireEvent.click(confirmBtn);

    expect(onConfirmMock).toHaveBeenCalledWith(mockInvoice);
  });

  it('exibe estado de carregamento e desativa botões quando loading é true', () => {
    render(
      <ConfirmIssueInvoiceModal
        isOpen={true}
        invoice={mockInvoice}
        loading={true}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    expect(screen.getByText('Emitindo...')).toBeInTheDocument();
    expect(screen.getByTestId('btn-confirm-issue-invoice')).toBeDisabled();
    expect(screen.getByTestId('btn-cancel-issue-modal')).toBeDisabled();
  });
});
