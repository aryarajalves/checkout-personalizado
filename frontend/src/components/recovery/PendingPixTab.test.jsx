import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import PendingPixTab from './PendingPixTab';

describe('PendingPixTab Component - Exclusão Individual e em Massa', () => {
  const mockOrders = [
    {
      order_id: 101,
      order_code: 'ORD-20261017-1E3A16',
      customer_name: 'Aryaraj Alves',
      customer_email: 'aryaraj@teste.com',
      customer_phone: '85988146141',
      customer_phone_formatted: '+55 (85) 8814-6141',
      customer_phone_ddi: '55',
      product_name: 'Bússola Astrológica',
      offer_name: 'Oferta Principal',
      amount_brl: 11.4,
      status: 'waiting_payment',
      qr_code_text: '00020101021226580014br.gov.bcb.pix...',
      created_at: '2026-10-17T11:32:24Z',
    },
    {
      order_id: 102,
      order_code: 'ORD-20261017-BC1EA9',
      customer_name: 'Aryaraj Alves',
      customer_email: 'aryaraj@teste.com',
      customer_phone: '85988146141',
      customer_phone_formatted: '+55 (85) 8814-6141',
      customer_phone_ddi: '55',
      product_name: 'Bússola Astrológica',
      offer_name: 'Oferta Principal',
      amount_brl: 11.4,
      status: 'pending',
      qr_code_text: '00020101021226580014br.gov.bcb.pix...',
      created_at: '2026-10-17T11:32:17Z',
    },
  ];

  it('renders table with select all checkbox and individual row checkboxes and trash buttons', () => {
    render(
      <PendingPixTab
        orders={mockOrders}
        loading={false}
        onReload={vi.fn()}
        searchQuery=""
        onSearchChange={vi.fn()}
        statusFilter="all"
        onStatusFilterChange={vi.fn()}
        onDeletePixOrder={vi.fn()}
        onBulkDeletePixOrders={vi.fn()}
      />
    );

    expect(screen.getByTestId('select-all-pix-checkbox')).toBeInTheDocument();
    expect(screen.getByTestId('select-pix-checkbox-101')).toBeInTheDocument();
    expect(screen.getByTestId('select-pix-checkbox-102')).toBeInTheDocument();

    expect(screen.getByTestId('btn-delete-pix-101')).toBeInTheDocument();
    expect(screen.getByTestId('btn-delete-pix-102')).toBeInTheDocument();
  });

  it('selects multiple pix orders and toggles bulk actions bar', () => {
    render(
      <PendingPixTab
        orders={mockOrders}
        loading={false}
        onReload={vi.fn()}
        searchQuery=""
        onSearchChange={vi.fn()}
        statusFilter="all"
        onStatusFilterChange={vi.fn()}
        onDeletePixOrder={vi.fn()}
        onBulkDeletePixOrders={vi.fn()}
      />
    );

    expect(screen.queryByTestId('recovery-bulk-actions-pix-bar')).not.toBeInTheDocument();

    // Seleciona primeiro
    fireEvent.click(screen.getByTestId('select-pix-checkbox-101'));
    expect(screen.getByTestId('recovery-bulk-actions-pix-bar')).toBeInTheDocument();
    expect(screen.getByText(/1 pedido Pix selecionado/i)).toBeInTheDocument();

    // Seleciona segundo
    fireEvent.click(screen.getByTestId('select-pix-checkbox-102'));
    expect(screen.getByText(/2 pedidos Pix selecionados/i)).toBeInTheDocument();

    // Desmarca todos
    fireEvent.click(screen.getByTestId('btn-clear-selection-pix'));
    expect(screen.queryByTestId('recovery-bulk-actions-pix-bar')).not.toBeInTheDocument();
  });

  it('selects all orders on page with header checkbox', () => {
    render(
      <PendingPixTab
        orders={mockOrders}
        loading={false}
        onReload={vi.fn()}
        searchQuery=""
        onSearchChange={vi.fn()}
        statusFilter="all"
        onStatusFilterChange={vi.fn()}
        onDeletePixOrder={vi.fn()}
        onBulkDeletePixOrders={vi.fn()}
      />
    );

    const selectAllCb = screen.getByTestId('select-all-pix-checkbox');
    fireEvent.click(selectAllCb);

    expect(screen.getByTestId('recovery-bulk-actions-pix-bar')).toBeInTheDocument();
    expect(screen.getByText(/2 pedidos Pix selecionados/i)).toBeInTheDocument();

    fireEvent.click(selectAllCb);
    expect(screen.queryByTestId('recovery-bulk-actions-pix-bar')).not.toBeInTheDocument();
  });

  it('opens confirmation modal and executes single pix order deletion', async () => {
    const mockDelete = vi.fn().mockResolvedValue(true);

    render(
      <PendingPixTab
        orders={mockOrders}
        loading={false}
        onReload={vi.fn()}
        searchQuery=""
        onSearchChange={vi.fn()}
        statusFilter="all"
        onStatusFilterChange={vi.fn()}
        onDeletePixOrder={mockDelete}
        onBulkDeletePixOrders={vi.fn()}
      />
    );

    const deleteBtn = screen.getByTestId('btn-delete-pix-101');
    fireEvent.click(deleteBtn);

    const modal = screen.getByTestId('confirm-delete-pix-modal-content');
    expect(modal).toBeInTheDocument();
    expect(modal).toHaveTextContent('ORD-20261017-1E3A16');

    const confirmBtn = screen.getByTestId('btn-confirm-delete-pix');
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(mockDelete).toHaveBeenCalledWith(101);
    });
  });

  it('opens confirmation modal and executes bulk pix order deletion', async () => {
    const mockBulkDelete = vi.fn().mockResolvedValue(true);

    render(
      <PendingPixTab
        orders={mockOrders}
        loading={false}
        onReload={vi.fn()}
        searchQuery=""
        onSearchChange={vi.fn()}
        statusFilter="all"
        onStatusFilterChange={vi.fn()}
        onDeletePixOrder={vi.fn()}
        onBulkDeletePixOrders={mockBulkDelete}
      />
    );

    fireEvent.click(screen.getByTestId('select-all-pix-checkbox'));
    const bulkDeleteBtn = screen.getByTestId('btn-bulk-delete-pix');
    fireEvent.click(bulkDeleteBtn);

    const modal = screen.getByTestId('confirm-delete-pix-modal-content');
    expect(modal).toBeInTheDocument();
    expect(modal).toHaveTextContent('Excluir Pedidos Pix em Massa');
    expect(modal).toHaveTextContent('2 pedidos Pix selecionados');

    const confirmBtn = screen.getByTestId('btn-confirm-delete-pix');
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(mockBulkDelete).toHaveBeenCalledWith([101, 102]);
    });
  });

  it('renders pagination bar and triggers onPageChange when clicking next page', () => {
    const onPageChange = vi.fn();

    render(
      <PendingPixTab
        orders={mockOrders}
        totalOrders={45}
        currentPage={1}
        pageSize={20}
        onPageChange={onPageChange}
        loading={false}
        onReload={vi.fn()}
        searchQuery=""
        onSearchChange={vi.fn()}
        statusFilter="all"
        onStatusFilterChange={vi.fn()}
        onDeletePixOrder={vi.fn()}
        onBulkDeletePixOrders={vi.fn()}
      />
    );

    const paginationBar = screen.getByTestId('pix-pagination-bar');
    expect(paginationBar).toBeInTheDocument();
    expect(paginationBar).toHaveTextContent('Mostrando 1 a 20 de 45 pedidos Pix (20 por página)');

    fireEvent.click(screen.getByTestId('pix-pagination-bar-next'));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });
});
