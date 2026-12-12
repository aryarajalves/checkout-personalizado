import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ProductsTable from './ProductsTable';

describe('ProductsTable - Botão Editar Checkout e Ações', () => {
  const mockProducts = [
    {
      id: 1,
      name: 'Curso Mestres do Tráfego',
      slug: 'mestres-trafego',
      price_brl: 197.0,
      price_usd: 39.9,
      payment_methods: 'all',
      is_active: true,
      split_rules: [{ recipient_id: 1, percentage: 30 }],
      offers: [{ id: 101, name: 'Oferta Principal', price_brl: 197.0 }],
    },
  ];

  it('deve renderizar o botão "Editar Checkout" e disparar onManageAppearance ao clicar', () => {
    const handleManageAppearance = vi.fn();
    const handleEdit = vi.fn();
    const handleManageOffers = vi.fn();

    render(
      <ProductsTable
        products={mockProducts}
        loading={false}
        copiedSlug={null}
        onCopyLink={vi.fn()}
        onEdit={handleEdit}
        onConfigureSplit={vi.fn()}
        onManageOffers={handleManageOffers}
        onManageWebhooks={vi.fn()}
        onManagePixel={vi.fn()}
        onManageOrderBumps={vi.fn()}
        onManageUpsell={vi.fn()}
        onManageAppearance={handleManageAppearance}
        onManageConversion={vi.fn()}
        onManageDomain={vi.fn()}
        onManageABTest={vi.fn()}
        onManageSound={vi.fn()}
        onDelete={vi.fn()}
        onNewProduct={vi.fn()}
      />
    );

    const editCheckoutBtn = screen.getByTestId('btn-edit-checkout-1');
    expect(editCheckoutBtn).toBeInTheDocument();
    expect(editCheckoutBtn).toHaveTextContent('Editar Checkout');

    fireEvent.click(editCheckoutBtn);
    expect(handleManageAppearance).toHaveBeenCalledTimes(1);
    expect(handleManageAppearance).toHaveBeenCalledWith(mockProducts[0]);
  });

  it('deve disparar onEdit ao clicar no botão Editar', () => {
    const handleEdit = vi.fn();

    render(
      <ProductsTable
        products={mockProducts}
        loading={false}
        copiedSlug={null}
        onCopyLink={vi.fn()}
        onEdit={handleEdit}
        onConfigureSplit={vi.fn()}
        onManageOffers={vi.fn()}
        onManageWebhooks={vi.fn()}
        onManagePixel={vi.fn()}
        onManageOrderBumps={vi.fn()}
        onManageUpsell={vi.fn()}
        onManageAppearance={vi.fn()}
        onManageConversion={vi.fn()}
        onManageDomain={vi.fn()}
        onManageABTest={vi.fn()}
        onManageSound={vi.fn()}
        onDelete={vi.fn()}
        onNewProduct={vi.fn()}
      />
    );

    const editBtn = screen.getByTestId('btn-edit-1');
    fireEvent.click(editBtn);
    expect(handleEdit).toHaveBeenCalledTimes(1);
    expect(handleEdit).toHaveBeenCalledWith(mockProducts[0]);
  });

  it('deve destacar produto inativo com classe product-row-inactive, risco no nome/preço e badge Inativo', () => {
    const productsWithInactive = [
      ...mockProducts,
      {
        id: 2,
        name: 'Produto Pausado',
        slug: 'produto-pausado',
        price_brl: 97.0,
        payment_methods: 'pix_card',
        is_active: false,
        split_rules: [],
        offers: [],
      },
    ];

    render(
      <ProductsTable
        products={productsWithInactive}
        loading={false}
        copiedSlug={null}
        onCopyLink={vi.fn()}
        onEdit={vi.fn()}
        onConfigureSplit={vi.fn()}
        onManageOffers={vi.fn()}
        onManageWebhooks={vi.fn()}
        onManagePixel={vi.fn()}
        onManageOrderBumps={vi.fn()}
        onManageUpsell={vi.fn()}
        onManageAppearance={vi.fn()}
        onManageConversion={vi.fn()}
        onManageDomain={vi.fn()}
        onManageABTest={vi.fn()}
        onManageSound={vi.fn()}
        onDelete={vi.fn()}
        onNewProduct={vi.fn()}
      />
    );

    const activeRow = screen.getByTestId('product-row-1');
    const inactiveRow = screen.getByTestId('product-row-2');

    expect(activeRow).not.toHaveClass('product-row-inactive');
    expect(inactiveRow).toHaveClass('product-row-inactive');

    const inactiveTitle = screen.getByText('Produto Pausado');
    expect(inactiveTitle).toHaveStyle({ textDecoration: 'line-through' });

    const inactiveSlug = screen.getByText('/pay/produto-pausado');
    expect(inactiveSlug).toHaveStyle({ textDecoration: 'line-through' });

    expect(screen.getByText('Inativo')).toBeInTheDocument();
  });
});
