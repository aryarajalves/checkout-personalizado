import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import ConfirmDeleteOfferModal from './ConfirmDeleteOfferModal';

describe('ConfirmDeleteOfferModal Component', () => {
  const mockOffer = {
    id: 102,
    name: 'Oferta Especial 50% OFF',
    slug: 'produto-teste-oferta-50',
    price_brl: 47.0,
  };

  it('não renderiza quando isOpen é false ou offer é nulo', () => {
    const { container: c1 } = render(
      <ConfirmDeleteOfferModal
        isOpen={false}
        offer={mockOffer}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect(c1.firstChild).toBeNull();

    const { container: c2 } = render(
      <ConfirmDeleteOfferModal
        isOpen={true}
        offer={null}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect(c2.firstChild).toBeNull();
  });

  it('renderiza o popup centralizado com o nome da oferta, produto e slug de checkout', () => {
    render(
      <ConfirmDeleteOfferModal
        isOpen={true}
        offer={mockOffer}
        productName="Bússola Astrológica"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    expect(screen.getByTestId('confirm-delete-offer-modal')).toBeInTheDocument();
    expect(screen.getByText('Excluir Oferta')).toBeInTheDocument();
    expect(screen.getByText('"Oferta Especial 50% OFF"')).toBeInTheDocument();
    expect(screen.getByText('"Bússola Astrológica"')).toBeInTheDocument();
    expect(screen.getByText('/pay/produto-teste-oferta-50')).toBeInTheDocument();
  });

  it('chama onCancel ao clicar no botão Cancelar', () => {
    const handleCancel = vi.fn();
    render(
      <ConfirmDeleteOfferModal
        isOpen={true}
        offer={mockOffer}
        onConfirm={vi.fn()}
        onCancel={handleCancel}
      />
    );

    fireEvent.click(screen.getByTestId('cancel-delete-offer-btn'));
    expect(handleCancel).toHaveBeenCalledTimes(1);
  });

  it('chama onConfirm passando o objeto da oferta ao confirmar exclusão', () => {
    const handleConfirm = vi.fn();
    render(
      <ConfirmDeleteOfferModal
        isOpen={true}
        offer={mockOffer}
        onConfirm={handleConfirm}
        onCancel={vi.fn()}
      />
    );

    fireEvent.click(screen.getByTestId('confirm-delete-offer-btn'));
    expect(handleConfirm).toHaveBeenCalledWith(mockOffer);
  });

  it('desabilita os botões e exibe estado de loading quando loading é true', () => {
    render(
      <ConfirmDeleteOfferModal
        isOpen={true}
        offer={mockOffer}
        loading={true}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    const cancelBtn = screen.getByTestId('cancel-delete-offer-btn');
    const confirmBtn = screen.getByTestId('confirm-delete-offer-btn');

    expect(cancelBtn).toBeDisabled();
    expect(confirmBtn).toBeDisabled();
    expect(screen.getByText('Excluindo...')).toBeInTheDocument();
  });
});
