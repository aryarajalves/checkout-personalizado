import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import ConfirmDeletePixOrderModal from './ConfirmDeletePixOrderModal';

describe('ConfirmDeletePixOrderModal Component', () => {
  it('does not render when isOpen is false', () => {
    render(
      <ConfirmDeletePixOrderModal
        isOpen={false}
        order={{ order_id: 1, customer_name: 'Aryaraj' }}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect(screen.queryByTestId('confirm-delete-pix-modal-content')).not.toBeInTheDocument();
  });

  it('renders single pix order deletion modal and calls handlers', () => {
    const handleConfirm = vi.fn();
    const handleCancel = vi.fn();

    render(
      <ConfirmDeletePixOrderModal
        isOpen={true}
        order={{ order_id: 10, order_code: 'ORD-123', customer_name: 'Aryaraj Alves', amount_brl: 67.0 }}
        selectedCount={0}
        loading={false}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />
    );

    const modal = screen.getByTestId('confirm-delete-pix-modal-content');
    expect(modal).toBeInTheDocument();
    expect(modal).toHaveTextContent('Excluir Pedido Pix');
    expect(modal).toHaveTextContent('ORD-123');
    expect(modal).toHaveTextContent('Aryaraj Alves');
    expect(modal).toHaveTextContent('R$ 67,00');

    fireEvent.click(screen.getByTestId('btn-cancel-delete-pix'));
    expect(handleCancel).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('btn-confirm-delete-pix'));
    expect(handleConfirm).toHaveBeenCalledTimes(1);
  });

  it('renders bulk pix order deletion modal with count', () => {
    render(
      <ConfirmDeletePixOrderModal
        isOpen={true}
        order={null}
        selectedCount={4}
        loading={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    const modal = screen.getByTestId('confirm-delete-pix-modal-content');
    expect(modal).toBeInTheDocument();
    expect(modal).toHaveTextContent('Excluir Pedidos Pix em Massa');
    expect(modal).toHaveTextContent('4 pedidos Pix selecionados');
    expect(screen.getByTestId('btn-confirm-delete-pix')).toHaveTextContent('Excluir 4 Pedidos');
  });

  it('disables buttons when loading is true', () => {
    render(
      <ConfirmDeletePixOrderModal
        isOpen={true}
        order={{ order_id: 1 }}
        loading={true}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    expect(screen.getByTestId('btn-cancel-delete-pix-x')).toBeDisabled();
    expect(screen.getByTestId('btn-cancel-delete-pix')).toBeDisabled();
    expect(screen.getByTestId('btn-confirm-delete-pix')).toBeDisabled();
    expect(screen.getByText('Excluindo...')).toBeInTheDocument();
  });
});
