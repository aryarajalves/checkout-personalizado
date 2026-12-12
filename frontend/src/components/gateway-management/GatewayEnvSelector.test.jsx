import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import GatewayEnvSelector from './GatewayEnvSelector';

describe('GatewayEnvSelector Component', () => {
  it('renders Pagar.me portal link', () => {
    render(<GatewayEnvSelector gatewayName="pagarme" environment="sandbox" onChangeEnv={vi.fn()} />);
    expect(screen.getByTestId('link-portal-pagarme')).toHaveAttribute('href', 'https://dash.pagar.me/');
  });

  it('switches NOWPayments link between sandbox and production', () => {
    const { rerender } = render(
      <GatewayEnvSelector gatewayName="nowpayments" environment="sandbox" onChangeEnv={vi.fn()} />
    );
    expect(screen.getByTestId('link-portal-nowpayments')).toHaveAttribute(
      'href',
      'https://account-sandbox.nowpayments.io/'
    );

    rerender(<GatewayEnvSelector gatewayName="nowpayments" environment="production" onChangeEnv={vi.fn()} />);
    expect(screen.getByTestId('link-portal-nowpayments')).toHaveAttribute(
      'href',
      'https://account.nowpayments.io/'
    );
  });

  it('switches Asaas link between sandbox and production', () => {
    const { rerender } = render(
      <GatewayEnvSelector gatewayName="asaas" environment="sandbox" onChangeEnv={vi.fn()} />
    );
    expect(screen.getByTestId('link-portal-asaas')).toHaveAttribute('href', 'https://sandbox.asaas.com/');

    rerender(<GatewayEnvSelector gatewayName="asaas" environment="production" onChangeEnv={vi.fn()} />);
    expect(screen.getByTestId('link-portal-asaas')).toHaveAttribute('href', 'https://www.asaas.com/');
  });
});
