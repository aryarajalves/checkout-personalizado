import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import DigitalWalletButton from './DigitalWalletButton';

describe('DigitalWalletButton Component', () => {
  it('renders digital wallet express container and Apple Pay button by default', () => {
    const onPayWithWallet = vi.fn();
    render(
      <DigitalWalletButton
        product={{ enable_digital_wallets: true }}
        totalPriceBrl={197.00}
        onPayWithWallet={onPayWithWallet}
      />
    );

    expect(screen.getByTestId('digital-wallet-container')).toBeInTheDocument();
    expect(screen.getByText('Checkout Express Mobile')).toBeInTheDocument();
    expect(screen.getByTestId('apple-pay-button')).toBeInTheDocument();
    expect(screen.getByText('(Pagar R$ 197.00)')).toBeInTheDocument();
  });

  it('switches between Apple Pay and Google Pay tab', () => {
    render(
      <DigitalWalletButton
        product={{ enable_digital_wallets: true }}
        totalPriceBrl={97.50}
        onPayWithWallet={vi.fn()}
      />
    );

    const googleTab = screen.getByTestId('switch-wallet-google');
    fireEvent.click(googleTab);

    expect(screen.getByTestId('google-pay-button')).toBeInTheDocument();
    expect(screen.queryByTestId('apple-pay-button')).not.toBeInTheDocument();

    const appleTab = screen.getByTestId('switch-wallet-apple');
    fireEvent.click(appleTab);

    expect(screen.getByTestId('apple-pay-button')).toBeInTheDocument();
  });

  it('calls onPayWithWallet when clicking Apple Pay button', () => {
    const onPayWithWallet = vi.fn();
    render(
      <DigitalWalletButton
        product={{ enable_digital_wallets: true }}
        totalPriceBrl={299.00}
        onPayWithWallet={onPayWithWallet}
      />
    );

    const btn = screen.getByTestId('apple-pay-button');
    fireEvent.click(btn);

    expect(onPayWithWallet).toHaveBeenCalledTimes(1);
    expect(onPayWithWallet).toHaveBeenCalledWith('apple_pay', expect.stringContaining('tok_wallet_apple_pay_'));
  });

  it('calls onPayWithWallet when clicking Google Pay button', () => {
    const onPayWithWallet = vi.fn();
    render(
      <DigitalWalletButton
        product={{ enable_digital_wallets: true }}
        totalPriceBrl={150.00}
        onPayWithWallet={onPayWithWallet}
      />
    );

    fireEvent.click(screen.getByTestId('switch-wallet-google'));
    const btn = screen.getByTestId('google-pay-button');
    fireEvent.click(btn);

    expect(onPayWithWallet).toHaveBeenCalledTimes(1);
    expect(onPayWithWallet).toHaveBeenCalledWith('google_pay', expect.stringContaining('tok_wallet_google_pay_'));
  });

  it('does not render when enable_digital_wallets is false', () => {
    render(
      <DigitalWalletButton
        product={{ enable_digital_wallets: false }}
        totalPriceBrl={100}
        onPayWithWallet={vi.fn()}
      />
    );

    expect(screen.queryByTestId('digital-wallet-container')).not.toBeInTheDocument();
  });

  it('renders loading state when submitting is true', () => {
    render(
      <DigitalWalletButton
        product={{ enable_digital_wallets: true }}
        totalPriceBrl={100}
        onPayWithWallet={vi.fn()}
        submitting={true}
      />
    );

    expect(screen.getByText('Autenticando Apple Pay...')).toBeInTheDocument();
    expect(screen.getByTestId('apple-pay-button')).toBeDisabled();
  });
});
