import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import CheckoutAsaasInstallmentForm from './CheckoutAsaasInstallmentForm';

describe('CheckoutAsaasInstallmentForm - Boleto & Pix Parcelado (Asaas)', () => {
  const defaultProduct = {
    enable_asaas_installments: true,
    asaas_max_installments: 12,
    asaas_free_installments_count: 1,
    asaas_interest_payer: 'producer',
    asaas_interest_percent: 0,
    asaas_require_entry_pix: true,
  };

  it('renderiza o formulário de carnê com título e explicações', () => {
    render(
      <CheckoutAsaasInstallmentForm
        product={defaultProduct}
        totalPriceBrl={1200}
        asaasData={{ installments: 6 }}
        onAsaasChange={vi.fn()}
      />
    );

    expect(screen.getByTestId('checkout-asaas-installment-form')).toBeInTheDocument();
    expect(screen.getByText('Carnê Digital & BolePix Parcelado')).toBeInTheDocument();
    expect(screen.getByTestId('select-asaas-installments')).toBeInTheDocument();
    expect(screen.getByText('Sem consulta ao SPC/Serasa')).toBeInTheDocument();
  });

  it('dispara onAsaasChange ao alterar a quantidade de parcelas no select', () => {
    const onAsaasChange = vi.fn();
    render(
      <CheckoutAsaasInstallmentForm
        product={defaultProduct}
        totalPriceBrl={1000}
        asaasData={{ installments: 2 }}
        onAsaasChange={onAsaasChange}
      />
    );

    const select = screen.getByTestId('select-asaas-installments');
    fireEvent.change(select, { target: { value: '4' } });

    expect(onAsaasChange).toHaveBeenCalledWith(4);
  });

  it('exibe detalhamento da 1ª parcela como Entrada Pix quando requireEntryPix for true', () => {
    render(
      <CheckoutAsaasInstallmentForm
        product={{ ...defaultProduct, asaas_require_entry_pix: true }}
        totalPriceBrl={600}
        asaasData={{ installments: 3 }}
        onAsaasChange={vi.fn()}
      />
    );

    expect(screen.getByText(/1ª Parcela \(Entrada Pix\):/i)).toBeInTheDocument();
    expect(screen.getByText(/2x Mensais no Carnê:/i)).toBeInTheDocument();
  });

  it('calcula sem juros quando o produtor absorve os juros mesmo com taxa configurada', () => {
    render(
      <CheckoutAsaasInstallmentForm
        product={{
          ...defaultProduct,
          asaas_interest_payer: 'producer',
          asaas_interest_percent: 2.5,
          asaas_free_installments_count: 1,
        }}
        totalPriceBrl={1000}
        asaasData={{ installments: 4 }}
        onAsaasChange={vi.fn()}
      />
    );

    expect(screen.getByTestId('checkout-asaas-installment-form')).toBeInTheDocument();
    const select = screen.getByTestId('select-asaas-installments');
    // Deve mostrar "4x de R$ 250,00 sem juros"
    expect(select).toHaveTextContent('4x de R$ 250,00 sem juros');
  });

  it('calcula parcelas sem juros até free_installments_count e com juros acima disso quando comprador paga', () => {
    render(
      <CheckoutAsaasInstallmentForm
        product={{
          ...defaultProduct,
          asaas_interest_payer: 'buyer',
          asaas_interest_percent: 2.0,
          asaas_free_installments_count: 2,
        }}
        totalPriceBrl={1000}
        asaasData={{ installments: 2 }}
        onAsaasChange={vi.fn()}
      />
    );

    const select = screen.getByTestId('select-asaas-installments');
    // 2x é sem juros
    expect(select).toHaveTextContent('2x de R$ 500,00 sem juros');
    // 3x tem juros (total com juros de 2% x 3 = 6% -> 1060)
    expect(select).toHaveTextContent('3x de R$ 353,33 (Total R$ 1.060,00)');
  });
});
