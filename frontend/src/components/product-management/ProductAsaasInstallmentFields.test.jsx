import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import ProductAsaasInstallmentFields from './ProductAsaasInstallmentFields';

describe('ProductAsaasInstallmentFields - Configuração de Carnê Asaas no Produto', () => {
  it('renderiza o bloco desabilitado quando enable_asaas_installments for false', () => {
    const formData = {
      enable_asaas_installments: false,
    };
    render(<ProductAsaasInstallmentFields formData={formData} setFormData={vi.fn()} />);

    expect(screen.getByTestId('asaas-installments-config-section')).toBeInTheDocument();
    expect(screen.getByText('Desabilitado')).toBeInTheDocument();
    expect(screen.queryByTestId('select-asaas-max-installments')).not.toBeInTheDocument();
  });

  it('habilita e exibe campos ao marcar o checkbox', () => {
    const setFormData = vi.fn();
    const formData = {
      enable_asaas_installments: false,
    };
    render(<ProductAsaasInstallmentFields formData={formData} setFormData={setFormData} />);

    const toggle = screen.getByTestId('toggle-asaas-installments');
    fireEvent.click(toggle);

    expect(setFormData).toHaveBeenCalled();
  });

  it('renderiza campos de parcelas, juros, pagador e preview quando habilitado', () => {
    const formData = {
      enable_asaas_installments: true,
      asaas_max_installments: 6,
      asaas_free_installments_count: 2,
      asaas_interest_payer: 'buyer',
      asaas_interest_percent: 2.0,
      asaas_require_entry_pix: true,
      price_brl: 300.0,
    };
    const setFormData = vi.fn();

    render(<ProductAsaasInstallmentFields formData={formData} setFormData={setFormData} />);

    expect(screen.getByTestId('select-asaas-max-installments')).toBeInTheDocument();
    expect(screen.queryByTestId('select-asaas-free-installments')).not.toBeInTheDocument();
    expect(screen.getByTestId('select-asaas-interest-payer')).toBeInTheDocument();
    expect(screen.getByTestId('input-asaas-interest-percent')).toBeInTheDocument();
    expect(screen.getByTestId('toggle-asaas-require-entry-pix')).toBeInTheDocument();
    expect(screen.getByTestId('asaas-installment-preview-grid')).toBeInTheDocument();

    // Alterar pagador de juros
    fireEvent.change(screen.getByTestId('select-asaas-interest-payer'), { target: { value: 'producer' } });
    expect(setFormData).toHaveBeenCalled();

    // Alterar taxa de juros
    fireEvent.change(screen.getByTestId('input-asaas-interest-percent'), { target: { value: '2.5' } });
    expect(setFormData).toHaveBeenCalled();

    // Alterar parcelas máximas
    fireEvent.change(screen.getByTestId('select-asaas-max-installments'), { target: { value: '12' } });
    expect(setFormData).toHaveBeenCalled();
  });

  it('exibe badges de sem juros e com juros no preview de acordo com as regras', () => {
    const formData = {
      enable_asaas_installments: true,
      asaas_max_installments: 4,
      asaas_free_installments_count: 2,
      asaas_interest_payer: 'buyer',
      asaas_interest_percent: 3.0,
      price_brl: 200.0,
    };

    render(<ProductAsaasInstallmentFields formData={formData} setFormData={vi.fn()} />);

    // 2x deve ser com juros (1x sem juros por padrão quando buyer paga juros)
    const card2x = screen.getByTestId('preview-asaas-installment-2x');
    expect(card2x).toHaveTextContent('Com juros');

    // 3x deve ser com juros (n > freeInst 2 e buyer paga juros)
    const card3x = screen.getByTestId('preview-asaas-installment-3x');
    expect(card3x).toHaveTextContent('Com juros');

    // 4x deve ser com juros
    const card4x = screen.getByTestId('preview-asaas-installment-4x');
    expect(card4x).toHaveTextContent('Com juros');
  });

  it('todas as parcelas são sem juros se interest_payer for producer', () => {
    const formData = {
      enable_asaas_installments: true,
      asaas_max_installments: 4,
      asaas_free_installments_count: 1,
      asaas_interest_payer: 'producer',
      asaas_interest_percent: 3.0,
      price_brl: 200.0,
    };

    render(<ProductAsaasInstallmentFields formData={formData} setFormData={vi.fn()} />);

    expect(screen.queryByTestId('select-asaas-free-installments')).not.toBeInTheDocument();
    expect(screen.queryByTestId('input-asaas-interest-percent')).not.toBeInTheDocument();

    const card2x = screen.getByTestId('preview-asaas-installment-2x');
    expect(card2x).toHaveTextContent('Sem juros');

    const card4x = screen.getByTestId('preview-asaas-installment-4x');
    expect(card4x).toHaveTextContent('Sem juros');
  });
});
