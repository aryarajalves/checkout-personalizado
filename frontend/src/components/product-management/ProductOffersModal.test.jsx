import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import ProductOffersModal from './ProductOffersModal';

describe('ProductOffersModal Component', () => {
  const mockProduct = {
    id: 1,
    name: 'Produto Jordão',
    slug: 'produto-jordao',
    offers: [
      {
        id: 101,
        name: 'Oferta Principal',
        slug: 'produto-jordao',
        price_brl: 97.0,
        price_usd: null,
        pricing_type: 'one_time',
        is_default: true,
      },
      {
        id: 102,
        name: 'Promoção 37',
        slug: 'produto-jordao-37',
        price_brl: 37.0,
        price_usd: null,
        pricing_type: 'one_time',
        is_default: false,
      },
      {
        id: 103,
        name: 'Assinatura Mensal',
        slug: 'produto-jordao-mensal',
        price_brl: 19.9,
        price_usd: null,
        pricing_type: 'recurring',
        billing_cycle: 'monthly',
        is_default: false,
      },
    ],
  };

  it('não renderiza quando isOpen é false ou product é nulo', () => {
    const { container: c1 } = render(
      <ProductOffersModal
        isOpen={false}
        product={mockProduct}
        onClose={vi.fn()}
      />
    );
    expect(c1.firstChild).toBeNull();

    const { container: c2 } = render(
      <ProductOffersModal
        isOpen={true}
        product={null}
        onClose={vi.fn()}
      />
    );
    expect(c2.firstChild).toBeNull();
  });

  it('renderiza título, lista de ofertas e botão de nova oferta', () => {
    render(
      <ProductOffersModal
        isOpen={true}
        product={mockProduct}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText('Ofertas & Preços: Produto Jordão')).toBeInTheDocument();
    expect(screen.getByText('Ofertas Cadastradas (3)')).toBeInTheDocument();
    expect(screen.getByTestId('open-add-offer-btn')).toBeInTheDocument();
    expect(screen.getByText('Oferta Principal')).toBeInTheDocument();
    expect(screen.getByText('Promoção 37')).toBeInTheDocument();
    expect(screen.getByText('Assinatura Mensal')).toBeInTheDocument();
  });

  it('abre o novo popup de criação de oferta ao clicar em "+ Nova Oferta / Preço"', () => {
    render(
      <ProductOffersModal
        isOpen={true}
        product={mockProduct}
        onClose={vi.fn()}
        onCreateOffer={vi.fn()}
      />
    );

    // Antes de clicar, o popup de criação não deve estar visível
    expect(screen.queryByTestId('create-offer-modal')).not.toBeInTheDocument();

    // Clica no botão para abrir novo popup
    fireEvent.click(screen.getByTestId('open-add-offer-btn'));

    // Agora o novo popup deve estar visível
    expect(screen.getByTestId('create-offer-modal')).toBeInTheDocument();
    expect(screen.getAllByText('Nova Oferta / Preço').length).toBeGreaterThanOrEqual(2);
  });

  it('permite copiar o link da oferta ao clicar no botão Copiar', () => {
    const handleCopy = vi.fn();
    render(
      <ProductOffersModal
        isOpen={true}
        product={mockProduct}
        copiedSlug="produto-jordao-37"
        onCopyLink={handleCopy}
        onClose={vi.fn()}
      />
    );

    const copyBtn = screen.getByTestId('copy-offer-link-102');
    fireEvent.click(copyBtn);
    expect(handleCopy).toHaveBeenCalledWith('produto-jordao-37');
    expect(screen.getByText('Copiado!')).toBeInTheDocument();
  });

  it('permite definir uma oferta como padrão chamando onUpdateOffer', () => {
    const handleUpdate = vi.fn();
    render(
      <ProductOffersModal
        isOpen={true}
        product={mockProduct}
        onUpdateOffer={handleUpdate}
        onClose={vi.fn()}
      />
    );

    const makeDefaultBtn = screen.getByTestId('make-default-offer-102');
    fireEvent.click(makeDefaultBtn);

    expect(handleUpdate).toHaveBeenCalledWith(1, 102, { is_default: true });
  });

  it('abre popup de confirmação centralizado ao clicar no botão de excluir oferta', () => {
    const handleDelete = vi.fn();
    render(
      <ProductOffersModal
        isOpen={true}
        product={mockProduct}
        onDeleteOffer={handleDelete}
        onClose={vi.fn()}
      />
    );

    // Clica no botão excluir da oferta 102
    fireEvent.click(screen.getByTestId('delete-offer-102'));

    // Popup de confirmação deve aparecer
    expect(screen.getByTestId('confirm-delete-offer-modal')).toBeInTheDocument();
    expect(screen.getByText('Excluir Oferta')).toBeInTheDocument();

    // Se clicar em Cancelar, fecha sem deletar
    fireEvent.click(screen.getByTestId('cancel-delete-offer-btn'));
    expect(screen.queryByTestId('confirm-delete-offer-modal')).not.toBeInTheDocument();
    expect(handleDelete).not.toHaveBeenCalled();

    // Clica novamente e confirma exclusão
    fireEvent.click(screen.getByTestId('delete-offer-102'));
    fireEvent.click(screen.getByTestId('confirm-delete-offer-btn'));

    expect(handleDelete).toHaveBeenCalledWith(1, 102);
    expect(screen.queryByTestId('confirm-delete-offer-modal')).not.toBeInTheDocument();
  });

  it('fecha o modal ao clicar no botão X ou Concluir', () => {
    const handleClose = vi.fn();
    render(
      <ProductOffersModal
        isOpen={true}
        product={mockProduct}
        onClose={handleClose}
      />
    );

    fireEvent.click(screen.getByTestId('close-offers-modal-btn'));
    expect(handleClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('footer-close-offers-btn'));
    expect(handleClose).toHaveBeenCalledTimes(2);
  });
});
