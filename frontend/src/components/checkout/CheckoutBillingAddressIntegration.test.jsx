import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import CheckoutPage from './CheckoutPage';
import * as checkoutApi from './checkoutApi';

vi.mock('../recovery/useLeadCapture', () => ({
  default: vi.fn(),
}));

const mockProduct = {
  id: 1,
  name: 'Mentoria High-Ticket VIP',
  slug: 'mentoria-vip',
  price_brl: 1500.0,
  require_cpf: false,
  require_billing_address: true,
  payment_methods: 'all',
  offers: [],
  order_bumps: [],
  upsells: [],
};

const mockOrder = {
  order_id: 201,
  order_code: 'ORD-20261019-ADDR',
  status: 'paid',
  payment_method: 'credit_card',
  amount_brl: 1500.0,
};

describe('CheckoutBillingAddress Integration in CheckoutPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(checkoutApi, 'fetchPublicProductApi').mockResolvedValue(mockProduct);
  });

  it('does NOT display Billing Address section when paymentMethod is Pix', async () => {
    render(<CheckoutPage slug="mentoria-vip" />);
    await screen.findByTestId('checkout-page');

    // Por padrão o método inicial é Pix
    expect(screen.queryByTestId('checkout-billing-address')).not.toBeInTheDocument();
  });

  it('displays Billing Address section when Cartão is selected on a product with require_billing_address=true', async () => {
    render(<CheckoutPage slug="mentoria-vip" />);
    await screen.findByTestId('checkout-page');

    // Clica na aba Cartão
    fireEvent.click(screen.getByTestId('tab-payment-card'));

    // Agora o bloco de endereço de cobrança deve estar visível
    expect(await screen.findByTestId('checkout-billing-address')).toBeInTheDocument();
    expect(screen.getByTestId('input-billing-zip-code')).toBeInTheDocument();
    expect(screen.getByTestId('input-billing-street')).toBeInTheDocument();
  });

  it('submits checkout payload with billing address fields when card is used', async () => {
    const processSpy = vi.spyOn(checkoutApi, 'processCheckoutApi').mockResolvedValue(mockOrder);

    render(<CheckoutPage slug="mentoria-vip" />);
    await screen.findByTestId('checkout-page');

    // Preenche dados pessoais
    fireEvent.change(screen.getByTestId('checkout-input-name'), { target: { value: 'Lucas Lima' } });
    fireEvent.change(screen.getByTestId('checkout-input-email'), { target: { value: 'lucas@example.com' } });
    fireEvent.change(screen.getByTestId('checkout-input-phone'), { target: { value: '11999998888' } });

    // Seleciona Cartão
    fireEvent.click(screen.getByTestId('tab-payment-card'));
    await screen.findByTestId('checkout-billing-address');

    // Preenche dados do cartão
    fireEvent.change(screen.getByTestId('input-card-number'), { target: { value: '4111 1111 1111 1111' } });
    fireEvent.change(screen.getByTestId('input-card-holder'), { target: { value: 'LUCAS LIMA' } });
    fireEvent.change(screen.getByTestId('input-card-expiry'), { target: { value: '12/28' } });
    fireEvent.change(screen.getByTestId('input-card-cvv'), { target: { value: '123' } });

    // Preenche endereço de cobrança
    fireEvent.change(screen.getByTestId('input-billing-zip-code'), { target: { value: '01310-100' } });
    fireEvent.change(screen.getByTestId('input-billing-street'), { target: { value: 'Avenida Paulista' } });
    fireEvent.change(screen.getByTestId('input-billing-number'), { target: { value: '1000' } });
    fireEvent.change(screen.getByTestId('input-billing-neighborhood'), { target: { value: 'Bela Vista' } });
    fireEvent.change(screen.getByTestId('input-billing-city'), { target: { value: 'São Paulo' } });
    fireEvent.change(screen.getByTestId('input-billing-state'), { target: { value: 'SP' } });

    // Finaliza compra
    fireEvent.click(screen.getByTestId('checkout-submit-button'));

    await waitFor(() => {
      expect(processSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Lucas Lima',
          email: 'lucas@example.com',
          payment_method: 'credit_card',
          billing_zip_code: '01310-100',
          billing_street: 'Avenida Paulista',
          billing_number: '1000',
          billing_neighborhood: 'Bela Vista',
          billing_city: 'São Paulo',
          billing_state: 'SP',
        })
      );
    });
  });

  it('displays Shipping Address for Pix when product has require_shipping_address=true', async () => {
    const physicalProduct = {
      ...mockProduct,
      name: 'Livro Físico - Manual do Expert',
      require_billing_address: false,
      require_shipping_address: true,
    };
    vi.spyOn(checkoutApi, 'fetchPublicProductApi').mockResolvedValue(physicalProduct);
    const processSpy = vi.spyOn(checkoutApi, 'processCheckoutApi').mockResolvedValue({
      ...mockOrder,
      payment_method: 'pix',
      qr_code_text: 'pixcode123',
    });

    render(<CheckoutPage slug="livro-fisico" />);
    await screen.findByTestId('checkout-page');

    // Bloco de endereço de entrega deve estar visível mesmo no Pix
    expect(await screen.findByTestId('checkout-billing-address')).toBeInTheDocument();
    expect(screen.getByText('Endereço de Entrega (Produto Físico)')).toBeInTheDocument();

    // Preenche dados pessoais
    fireEvent.change(screen.getByTestId('checkout-input-name'), { target: { value: 'Mariana Souza' } });
    fireEvent.change(screen.getByTestId('checkout-input-email'), { target: { value: 'mariana@example.com' } });
    fireEvent.change(screen.getByTestId('checkout-input-phone'), { target: { value: '11988887777' } });

    // Preenche endereço de entrega
    fireEvent.change(screen.getByTestId('input-billing-zip-code'), { target: { value: '20040-002' } });
    fireEvent.change(screen.getByTestId('input-billing-street'), { target: { value: 'Rua do Ouvidor' } });
    fireEvent.change(screen.getByTestId('input-billing-number'), { target: { value: '50' } });
    fireEvent.change(screen.getByTestId('input-billing-neighborhood'), { target: { value: 'Centro' } });
    fireEvent.change(screen.getByTestId('input-billing-city'), { target: { value: 'Rio de Janeiro' } });
    fireEvent.change(screen.getByTestId('input-billing-state'), { target: { value: 'RJ' } });

    // Submete com Pix
    fireEvent.click(screen.getByTestId('checkout-submit-button'));

    await waitFor(() => {
      expect(processSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Mariana Souza',
          email: 'mariana@example.com',
          payment_method: 'pix',
          billing_zip_code: '20040-002',
          billing_street: 'Rua do Ouvidor',
          billing_number: '50',
          billing_neighborhood: 'Centro',
          billing_city: 'Rio de Janeiro',
          billing_state: 'RJ',
        })
      );
    });
  });
});
