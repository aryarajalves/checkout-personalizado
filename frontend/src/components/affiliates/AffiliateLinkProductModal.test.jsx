import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import AffiliateLinkProductModal from './AffiliateLinkProductModal';

describe('AffiliateLinkProductModal Component', () => {
  it('excludes products already linked to the affiliate from the dropdown', () => {
    const affiliate = {
      id: 1,
      name: 'Hokage',
      affiliate_code: 'HOKAGE10',
      default_commission_percent: 20,
      product_links: [{ id: 10, product_id: 2, product_name: 'produto jordão' }],
    };

    const products = [
      { id: 1, name: 'Teta de Vaca', price_brl: 97 },
      { id: 2, name: 'produto jordão', price_brl: 97 },
      { id: 3, name: 'Bussola Astrologica', price_brl: 67 },
    ];

    render(
      <AffiliateLinkProductModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        affiliate={affiliate}
        products={products}
      />
    );

    expect(screen.getByRole('option', { name: /Teta de Vaca/i })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /produto jordão/i })).not.toBeInTheDocument();
    expect(screen.getByRole('option', { name: /Bussola Astrologica/i })).toBeInTheDocument();
  });

  it('shows empty message when all products are already linked', () => {
    const affiliate = {
      id: 1,
      name: 'Hokage',
      affiliate_code: 'HOKAGE10',
      default_commission_percent: 20,
      product_links: [{ id: 10, product_id: 1, product_name: 'Teta de Vaca' }],
    };

    render(
      <AffiliateLinkProductModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        affiliate={affiliate}
        products={[{ id: 1, name: 'Teta de Vaca', price_brl: 97 }]}
      />
    );

    const select = screen.getByTestId('select-link-product');
    expect(select).toBeDisabled();
    expect(screen.getByRole('option', { name: /Todos os produtos já estão vinculados/i })).toBeInTheDocument();
  });
});
