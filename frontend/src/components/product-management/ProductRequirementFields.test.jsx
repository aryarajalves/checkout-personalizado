import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ProductRequirementFields from './ProductRequirementFields';

describe('ProductRequirementFields Component', () => {
  it('renders digital wallets, CPF and unified address mode radio options', () => {
    const formData = { require_cpf: false, require_billing_address: false, require_shipping_address: false, enable_digital_wallets: true };
    const setFormData = vi.fn();

    render(<ProductRequirementFields formData={formData} setFormData={setFormData} />);

    expect(screen.getByTestId('toggle-product-enable-digital-wallets')).toBeInTheDocument();
    expect(screen.getByTestId('toggle-product-enable-digital-wallets')).toBeChecked();
    expect(screen.getByTestId('toggle-product-require-cpf')).toBeInTheDocument();
    expect(screen.getByTestId('toggle-product-require-cpf')).not.toBeChecked();

    expect(screen.getByTestId('product-address-mode-group')).toBeInTheDocument();
    expect(screen.getByTestId('radio-address-mode-none')).toBeChecked();
    expect(screen.getByTestId('radio-address-mode-billing')).not.toBeChecked();
    expect(screen.getByTestId('radio-address-mode-shipping')).not.toBeChecked();
  });

  it('triggers setFormData when toggling enable_digital_wallets', () => {
    const formData = { require_cpf: false, require_billing_address: false, enable_digital_wallets: true };
    const setFormData = vi.fn();

    render(<ProductRequirementFields formData={formData} setFormData={setFormData} />);

    const walletToggle = screen.getByTestId('toggle-product-enable-digital-wallets');
    fireEvent.click(walletToggle);

    expect(setFormData).toHaveBeenCalled();
    const updater = setFormData.mock.calls[0][0];
    const updated = updater(formData);
    expect(updated.enable_digital_wallets).toBe(false);
  });

  it('sets only require_billing_address when selecting billing mode', () => {
    const formData = { require_cpf: false, require_billing_address: false, require_shipping_address: true };
    const setFormData = vi.fn();

    render(<ProductRequirementFields formData={formData} setFormData={setFormData} />);

    expect(screen.getByTestId('radio-address-mode-shipping')).toBeChecked();
    fireEvent.click(screen.getByTestId('radio-address-mode-billing'));

    expect(setFormData).toHaveBeenCalled();
    const updater = setFormData.mock.calls[0][0];
    const updated = updater(formData);
    expect(updated.require_billing_address).toBe(true);
    expect(updated.require_shipping_address).toBe(false);
  });

  it('sets only require_shipping_address when selecting shipping mode', () => {
    const formData = { require_cpf: false, require_billing_address: true, require_shipping_address: false };
    const setFormData = vi.fn();

    render(<ProductRequirementFields formData={formData} setFormData={setFormData} />);

    expect(screen.getByTestId('radio-address-mode-billing')).toBeChecked();
    fireEvent.click(screen.getByTestId('radio-address-mode-shipping'));

    expect(setFormData).toHaveBeenCalled();
    const updater = setFormData.mock.calls[0][0];
    const updated = updater(formData);
    expect(updated.require_billing_address).toBe(false);
    expect(updated.require_shipping_address).toBe(true);
  });

  it('clears both address flags when selecting none mode', () => {
    const formData = { require_cpf: false, require_billing_address: true, require_shipping_address: false };
    const setFormData = vi.fn();

    render(<ProductRequirementFields formData={formData} setFormData={setFormData} />);

    fireEvent.click(screen.getByTestId('radio-address-mode-none'));

    expect(setFormData).toHaveBeenCalled();
    const updater = setFormData.mock.calls[0][0];
    const updated = updater(formData);
    expect(updated.require_billing_address).toBe(false);
    expect(updated.require_shipping_address).toBe(false);
  });
});
