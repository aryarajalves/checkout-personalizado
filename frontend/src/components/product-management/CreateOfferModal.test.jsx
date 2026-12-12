import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import CreateOfferModal from './CreateOfferModal';

describe('CreateOfferModal Component', () => {
  const mockProduct = {
    id: 42,
    name: 'Curso de Automação Pro',
    slug: 'curso-automacao-pro',
  };

  it('não renderiza nada quando isOpen é false ou product é nulo', () => {
    const { container: c1 } = render(
      <CreateOfferModal
        isOpen={false}
        product={mockProduct}
        onClose={vi.fn()}
        onCreateOffer={vi.fn()}
      />
    );
    expect(c1.firstChild).toBeNull();

    const { container: c2 } = render(
      <CreateOfferModal
        isOpen={true}
        product={null}
        onClose={vi.fn()}
        onCreateOffer={vi.fn()}
      />
    );
    expect(c2.firstChild).toBeNull();
  });

  it('renderiza o popup com título, nome do produto e todos os campos', () => {
    render(
      <CreateOfferModal
        isOpen={true}
        product={mockProduct}
        onClose={vi.fn()}
        onCreateOffer={vi.fn()}
      />
    );

    expect(screen.getByTestId('create-offer-modal')).toBeInTheDocument();
    expect(screen.getByText('Nova Oferta / Preço')).toBeInTheDocument();
    expect(screen.getByText('Curso de Automação Pro')).toBeInTheDocument();
    expect(screen.getByTestId('input-new-offer-name')).toBeInTheDocument();
    expect(screen.getByTestId('input-new-offer-slug')).toBeInTheDocument();
    expect(screen.getByTestId('input-new-offer-price-brl')).toBeInTheDocument();
    expect(screen.getByTestId('input-new-offer-price-usd')).toBeInTheDocument();
    expect(screen.getByTestId('select-offer-pricing-type')).toBeInTheDocument();
    expect(screen.getByTestId('check-new-offer-default')).toBeInTheDocument();
  });

  it('gera slug automaticamente a partir do nome da oferta', () => {
    render(
      <CreateOfferModal
        isOpen={true}
        product={mockProduct}
        onClose={vi.fn()}
        onCreateOffer={vi.fn()}
      />
    );

    const nameInput = screen.getByTestId('input-new-offer-name');
    const slugInput = screen.getByTestId('input-new-offer-slug');

    fireEvent.change(nameInput, { target: { value: 'Black Friday 50% OFF' } });
    expect(slugInput.value).toBe('curso-automacao-pro-black-friday-50-off');
  });

  it('exibe mensagens de validação ao tentar submeter com campos vazios', async () => {
    const handleCreate = vi.fn();
    render(
      <CreateOfferModal
        isOpen={true}
        product={mockProduct}
        onClose={vi.fn()}
        onCreateOffer={handleCreate}
      />
    );

    fireEvent.click(screen.getByTestId('submit-new-offer-btn'));

    expect(screen.getByText('Nome da oferta é obrigatório.')).toBeInTheDocument();
    expect(screen.getByText('Slug de checkout é obrigatório.')).toBeInTheDocument();
    expect(screen.getByText('Informe um preço válido em Reais (BRL).')).toBeInTheDocument();
    expect(handleCreate).not.toHaveBeenCalled();
  });

  it('chama onCreateOffer e fecha o modal com payload correto ao submeter com sucesso', async () => {
    const handleCreate = vi.fn().mockResolvedValue({});
    const handleClose = vi.fn();

    render(
      <CreateOfferModal
        isOpen={true}
        product={mockProduct}
        onClose={handleClose}
        onCreateOffer={handleCreate}
      />
    );

    fireEvent.change(screen.getByTestId('input-new-offer-name'), { target: { value: 'Plano Especial' } });
    fireEvent.change(screen.getByTestId('input-new-offer-price-brl'), { target: { value: '147.50' } });
    fireEvent.change(screen.getByTestId('input-new-offer-price-usd'), { target: { value: '29.90' } });
    fireEvent.click(screen.getByTestId('check-new-offer-default'));

    fireEvent.click(screen.getByTestId('submit-new-offer-btn'));

    await waitFor(() => {
      expect(handleCreate).toHaveBeenCalledWith(42, {
        name: 'Plano Especial',
        slug: 'curso-automacao-pro-plano-especial',
        price_brl: 147.5,
        price_usd: 29.9,
        pricing_type: 'one_time',
        billing_cycle: 'monthly',
        is_default: true,
        is_active: true,
      });
      expect(handleClose).toHaveBeenCalledTimes(1);
    });
  });

  it('permite alternar para assinatura recorrente e selecionar ciclo de faturamento', async () => {
    const handleCreate = vi.fn().mockResolvedValue({});
    const handleClose = vi.fn();

    render(
      <CreateOfferModal
        isOpen={true}
        product={mockProduct}
        onClose={handleClose}
        onCreateOffer={handleCreate}
      />
    );

    fireEvent.change(screen.getByTestId('input-new-offer-name'), { target: { value: 'Comunidade Anual' } });
    fireEvent.change(screen.getByTestId('input-new-offer-price-brl'), { target: { value: '997.00' } });

    // Alternar para recorrente
    fireEvent.change(screen.getByTestId('select-offer-pricing-type'), { target: { value: 'recurring' } });

    // Ciclo de faturamento deve aparecer
    const cycleSelect = screen.getByTestId('select-offer-billing-cycle');
    expect(cycleSelect).toBeInTheDocument();
    fireEvent.change(cycleSelect, { target: { value: 'annual' } });

    fireEvent.click(screen.getByTestId('submit-new-offer-btn'));

    await waitFor(() => {
      expect(handleCreate).toHaveBeenCalledWith(42, {
        name: 'Comunidade Anual',
        slug: 'curso-automacao-pro-comunidade-anual',
        price_brl: 997,
        price_usd: null,
        pricing_type: 'recurring',
        billing_cycle: 'annual',
        is_default: false,
        is_active: true,
      });
    });
  });

  it('chama onClose ao clicar em Cancelar ou no botão X de fechar', () => {
    const handleClose = vi.fn();
    render(
      <CreateOfferModal
        isOpen={true}
        product={mockProduct}
        onClose={handleClose}
        onCreateOffer={vi.fn()}
      />
    );

    fireEvent.click(screen.getByTestId('close-create-offer-modal-btn'));
    expect(handleClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('cancel-create-offer-btn'));
    expect(handleClose).toHaveBeenCalledTimes(2);
  });
});
