import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import ProductModal from './ProductModal';

describe('ProductModal - Organização em Abas e Configuração de Produto', () => {
  const defaultProps = {
    isOpen: true,
    product: null,
    loading: false,
    onSave: vi.fn(),
    onCancel: vi.fn(),
  };

  it('renderiza os botões das 4 abas no topo do modal', () => {
    render(<ProductModal {...defaultProps} />);

    expect(screen.getByTestId('tab-product-general')).toBeInTheDocument();
    expect(screen.getByTestId('tab-product-pricing')).toBeInTheDocument();
    expect(screen.getByTestId('tab-product-installments')).toBeInTheDocument();
    expect(screen.getByTestId('tab-product-checkout-pixels')).toBeInTheDocument();
  });

  it('inicia na aba Geral com os campos principais de identificação e garantia', () => {
    render(<ProductModal {...defaultProps} />);

    expect(screen.getByTestId('tab-product-general')).toHaveClass('active');
    expect(screen.getByTestId('input-product-name')).toBeInTheDocument();
    expect(screen.getByTestId('input-product-slug')).toBeInTheDocument();
    expect(screen.getByTestId('input-product-description')).toBeInTheDocument();
    expect(screen.getByTestId('toggle-product-active')).toBeInTheDocument();
    expect(screen.getByTestId('input-product-warranty-days')).toBeInTheDocument();
    expect(screen.getByTestId('select-product-warranty-preset')).toBeInTheDocument();
    expect(screen.getByTestId('input-product-warranty-days')).toHaveValue(7);
  });

  it('alterna para a aba Preço & Pagamento e renderiza campos e sliders de desconto', () => {
    render(<ProductModal {...defaultProps} />);

    const pricingTab = screen.getByTestId('tab-product-pricing');
    fireEvent.click(pricingTab);

    expect(pricingTab).toHaveClass('active');
    expect(screen.getByTestId('input-product-price-brl')).toBeInTheDocument();
    expect(screen.getByTestId('input-product-price-usd')).toBeInTheDocument();
    expect(screen.getByTestId('select-product-payment-methods')).toBeInTheDocument();
    expect(screen.getByTestId('input-product-pix-discount')).toBeInTheDocument();
    expect(screen.getByTestId('slider-product-pix-discount')).toBeInTheDocument();
    expect(screen.getByTestId('input-product-crypto-discount')).toBeInTheDocument();
    expect(screen.getByTestId('slider-product-crypto-discount')).toBeInTheDocument();
  });

  it('alterna para a aba Parcelamento e renderiza configurações de cartão e carnê Asaas', () => {
    render(<ProductModal {...defaultProps} />);

    const installmentsTab = screen.getByTestId('tab-product-installments');
    fireEvent.click(installmentsTab);

    expect(installmentsTab).toHaveClass('active');
    expect(screen.getByTestId('select-product-max-installments')).toBeInTheDocument();
    expect(screen.getByTestId('toggle-asaas-installments')).toBeInTheDocument();
  });

  it('alterna para a aba Checkout & Pixels e renderiza requisitos e campos de pixels', () => {
    render(<ProductModal {...defaultProps} />);

    const checkoutPixelsTab = screen.getByTestId('tab-product-checkout-pixels');
    fireEvent.click(checkoutPixelsTab);

    expect(checkoutPixelsTab).toHaveClass('active');
    expect(screen.getByTestId('toggle-product-require-cpf')).toBeInTheDocument();
    expect(screen.getByTestId('input-product-meta-pixel-id')).toBeInTheDocument();
  });

  it('preenche valores existentes ao editar um produto com abas', () => {
    const existingProduct = {
      name: 'Mentoria Black',
      slug: 'mentoria-black',
      price_brl: 1000.0,
      price_usd: 200.0,
      payment_methods: 'all',
      is_active: true,
      require_cpf: false,
      pix_discount_percent: 10.0,
      crypto_discount_percent: 15.0,
    };

    render(<ProductModal {...defaultProps} product={existingProduct} />);

    // Aba Geral
    expect(screen.getByTestId('input-product-name')).toHaveValue('Mentoria Black');
    expect(screen.getByTestId('input-product-slug')).toHaveValue('mentoria-black');

    // Aba Preço
    fireEvent.click(screen.getByTestId('tab-product-pricing'));
    expect(screen.getByTestId('input-product-price-brl')).toHaveValue(1000);
    expect(screen.getByTestId('input-product-pix-discount')).toHaveValue(10);
    expect(screen.getByTestId('slider-product-pix-discount')).toHaveValue('10');
    expect(screen.getByTestId('input-product-crypto-discount')).toHaveValue(15);
    expect(screen.getByTestId('slider-product-crypto-discount')).toHaveValue('15');
  });

  it('atualiza o valor e sincroniza range slider na aba de Preço', () => {
    render(<ProductModal {...defaultProps} />);

    fireEvent.click(screen.getByTestId('tab-product-pricing'));

    const pixSlider = screen.getByTestId('slider-product-pix-discount');
    const pixInput = screen.getByTestId('input-product-pix-discount');

    fireEvent.change(pixSlider, { target: { value: '25' } });
    expect(pixInput).toHaveValue(25);
    expect(pixSlider).toHaveValue('25');

    const cryptoSlider = screen.getByTestId('slider-product-crypto-discount');
    const cryptoInput = screen.getByTestId('input-product-crypto-discount');

    fireEvent.change(cryptoSlider, { target: { value: '40' } });
    expect(cryptoInput).toHaveValue(40);
    expect(cryptoSlider).toHaveValue('40');
  });

  it('limita automaticamente o desconto entre 0 e 100 (clamp)', () => {
    render(<ProductModal {...defaultProps} />);

    fireEvent.click(screen.getByTestId('tab-product-pricing'));

    const pixInput = screen.getByTestId('input-product-pix-discount');
    fireEvent.change(pixInput, { target: { value: '150' } });
    expect(pixInput).toHaveValue(100);

    fireEvent.change(pixInput, { target: { value: '-10' } });
    expect(pixInput).toHaveValue(0);
  });

  it('redireciona para a aba que contém erro de validação ao tentar salvar', () => {
    render(<ProductModal {...defaultProps} />);

    // Navega para outra aba sem preencher o nome na aba Geral
    fireEvent.click(screen.getByTestId('tab-product-pricing'));
    expect(screen.getByTestId('tab-product-pricing')).toHaveClass('active');

    // Clica em Salvar
    fireEvent.click(screen.getByTestId('save-product-btn'));

    // Como nome e slug são obrigatórios na aba Geral, volta para a aba Geral
    expect(screen.getByTestId('tab-product-general')).toHaveClass('active');
    expect(screen.getByText('O nome do produto é obrigatório.')).toBeInTheDocument();
  });

  it('envia payload correto com os dados preenchidos através das abas ao salvar', () => {
    const onSave = vi.fn();
    render(<ProductModal {...defaultProps} onSave={onSave} />);

    // Preenche na Aba Geral
    fireEvent.change(screen.getByTestId('input-product-name'), { target: { value: 'Combo VIP' } });
    fireEvent.change(screen.getByTestId('input-product-member-area-url'), { target: { value: 'https://membros.com/vip' } });
    fireEvent.change(screen.getByTestId('input-product-warranty-days'), { target: { value: '15' } });

    // Preenche na Aba Preço
    fireEvent.click(screen.getByTestId('tab-product-pricing'));
    fireEvent.change(screen.getByTestId('input-product-price-brl'), { target: { value: '250' } });
    fireEvent.change(screen.getByTestId('input-product-pix-discount'), { target: { value: '12' } });
    fireEvent.change(screen.getByTestId('input-product-crypto-discount'), { target: { value: '8' } });

    fireEvent.click(screen.getByTestId('save-product-btn'));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Combo VIP',
        price_brl: 250,
        warranty_days: 15,
        pix_discount_percent: 12,
        crypto_discount_percent: 8,
        member_area_url: 'https://membros.com/vip',
      })
    );
  });
});
