import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import QrCodePixModal from './QrCodePixModal';

describe('QrCodePixModal Component', () => {
  const baseOrder = {
    order_id: 1,
    order_code: 'ORD-20261016-9DB55F',
    customer_name: 'ARYARAJ ALVES',
    amount_brl: 67,
    qr_code_base64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJ',
    qr_code_text: '00020101021226580014br.gov.bcb.pix',
  };

  it('renders centered modal with dark backdrop and normalizes base64 without duplicate prefix', () => {
    render(<QrCodePixModal order={baseOrder} isCopied={false} onCopyPix={vi.fn()} onClose={vi.fn()} />);

    const backdrop = screen.getByTestId('qr-code-modal');
    expect(backdrop).toHaveStyle({ position: 'fixed', display: 'flex' });
    expect(screen.getByTestId('qr-code-modal-image')).toHaveAttribute(
      'src',
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJ'
    );
  });

  it('keeps existing data:image prefix when qr_code_base64 already includes it', () => {
    const prefixedOrder = {
      ...baseOrder,
      qr_code_base64: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
    };
    render(<QrCodePixModal order={prefixedOrder} isCopied={false} onCopyPix={vi.fn()} onClose={vi.fn()} />);

    expect(screen.getByTestId('qr-code-modal-image')).toHaveAttribute(
      'src',
      'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='
    );
  });

  it('does NOT close on backdrop click, closes on ESC or close button', () => {
    const onClose = vi.fn();
    render(<QrCodePixModal order={baseOrder} isCopied={false} onCopyPix={vi.fn()} onClose={onClose} />);

    fireEvent.click(screen.getByTestId('qr-code-modal'));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('btn-close-qr-modal'));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('calls onCopyPix when clicking copy button', () => {
    const onCopyPix = vi.fn();
    render(<QrCodePixModal order={baseOrder} isCopied={false} onCopyPix={onCopyPix} onClose={vi.fn()} />);

    fireEvent.click(screen.getByTestId('btn-copy-qr-modal'));
    expect(onCopyPix).toHaveBeenCalledWith(baseOrder);
  });
});
