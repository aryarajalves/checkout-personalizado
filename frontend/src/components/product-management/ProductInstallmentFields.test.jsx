import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import ProductInstallmentFields from './ProductInstallmentFields';

describe('ProductInstallmentFields Component', () => {
  it('hides free installments and interest rate fields when interest_payer is producer', () => {
    const formData = {
      price_brl: 120.0,
      max_installments: 12,
      free_installments_count: 1,
      interest_rate_percent: 2.99,
      interest_payer: 'producer',
    };
    const setFormData = vi.fn();

    render(<ProductInstallmentFields formData={formData} setFormData={setFormData} />);

    expect(screen.getByTestId('installment-rules-config-section')).toBeInTheDocument();
    expect(screen.getByTestId('select-product-max-installments')).toHaveValue('12');
    expect(screen.getByTestId('select-interest-payer')).toHaveValue('producer');
    expect(screen.queryByTestId('select-product-free-installments')).not.toBeInTheDocument();
    expect(screen.queryByTestId('input-product-interest-rate')).not.toBeInTheDocument();
    expect(screen.getByText(/O produtor assume a taxa de parcelamento/i)).toBeInTheDocument();
  });

  it('shows and handles changes to free installments and interest rate when interest_payer is buyer', () => {
    const formData = {
      price_brl: 100.0,
      max_installments: 12,
      free_installments_count: 3,
      interest_rate_percent: 2.99,
      interest_payer: 'buyer',
    };
    const setFormData = vi.fn();

    render(<ProductInstallmentFields formData={formData} setFormData={setFormData} />);

    expect(screen.getByTestId('input-product-interest-rate')).toHaveValue(2.99);
    expect(screen.queryByTestId('select-product-free-installments')).not.toBeInTheDocument();

    const maxSelect = screen.getByTestId('select-product-max-installments');
    fireEvent.change(maxSelect, { target: { value: '6' } });
    expect(setFormData).toHaveBeenCalled();

    const rateInput = screen.getByTestId('input-product-interest-rate');
    fireEvent.change(rateInput, { target: { value: '1.99' } });
    expect(setFormData).toHaveBeenCalled();
  });

  it('renders preview grid with all installments "Sem juros" when interest_payer is producer', () => {
    const formData = {
      price_brl: 120.0,
      max_installments: 6,
      free_installments_count: 1,
      interest_rate_percent: 2.99,
      interest_payer: 'producer',
    };
    const setFormData = vi.fn();

    render(<ProductInstallmentFields formData={formData} setFormData={setFormData} />);

    expect(screen.getByTestId('installment-preview-grid')).toBeInTheDocument();

    // 1x a 6x devem estar no grid
    for (let i = 1; i <= 6; i++) {
      const card = screen.getByTestId(`preview-installment-${i}x`);
      expect(card).toBeInTheDocument();
      expect(within(card).getByText('Sem juros')).toBeInTheDocument();
      expect(within(card).getByText('Total: R$ 120,00')).toBeInTheDocument();
    }
  });

  it('renders 1x "Sem juros" and 2x+ "Com juros" with calculated totals when interest_payer is buyer', () => {
    const formData = {
      price_brl: 100.0,
      max_installments: 6,
      free_installments_count: 1,
      interest_rate_percent: 2.99,
      interest_payer: 'buyer',
    };
    const setFormData = vi.fn();

    render(<ProductInstallmentFields formData={formData} setFormData={setFormData} />);

    // 1x -> Sem juros
    const card1 = screen.getByTestId('preview-installment-1x');
    expect(within(card1).getByText('Sem juros')).toBeInTheDocument();
    expect(within(card1).getByText('Total: R$ 100,00')).toBeInTheDocument();

    // 2x, 3x, 4x, 6x -> Com juros
    const card2 = screen.getByTestId('preview-installment-2x');
    expect(within(card2).getByText('Com juros')).toBeInTheDocument();

    const card4 = screen.getByTestId('preview-installment-4x');
    expect(within(card4).getByText('Com juros')).toBeInTheDocument();
    // Valor total deve ser maior que 100 devido aos juros
    const total4Text = within(card4).getByText(/Total: R\$/).textContent;
    const total4Val = parseFloat(total4Text.replace('Total: R$', '').replace(',', '.').trim());
    expect(total4Val).toBeGreaterThan(100.0);

    const card6 = screen.getByTestId('preview-installment-6x');
    expect(within(card6).getByText('Com juros')).toBeInTheDocument();
    const total6Text = within(card6).getByText(/Total: R\$/).textContent;
    const total6Val = parseFloat(total6Text.replace('Total: R$', '').replace(',', '.').trim());
    expect(total6Val).toBeGreaterThan(100.0);
  });
});
