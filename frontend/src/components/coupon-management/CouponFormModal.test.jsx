import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import CouponFormModal from './CouponFormModal';

describe('CouponFormModal Component', () => {
  it('renders discount field as a range slider from 0 to 100 with default 10%', () => {
    render(
      <CouponFormModal
        isOpen={true}
        onClose={vi.fn()}
        onSave={vi.fn()}
        products={[{ id: 1, name: 'Produto Teste' }]}
      />
    );

    const slider = screen.getByTestId('input-coupon-discount');
    expect(slider).toHaveAttribute('type', 'range');
    expect(slider).toHaveAttribute('min', '0');
    expect(slider).toHaveAttribute('max', '100');
    expect(slider).toHaveValue('10');
    expect(screen.getByTestId('coupon-discount-value')).toHaveTextContent('10%');
  });

  it('updates discount percentage badge and submits selected slider value', () => {
    const onSave = vi.fn();
    render(
      <CouponFormModal
        isOpen={true}
        onClose={vi.fn()}
        onSave={onSave}
        products={[{ id: 1, name: 'Produto Teste' }]}
      />
    );

    fireEvent.change(screen.getByTestId('input-coupon-code'), { target: { value: 'PROMO25' } });
    fireEvent.change(screen.getByTestId('input-coupon-discount'), { target: { value: '25' } });

    expect(screen.getByTestId('coupon-discount-value')).toHaveTextContent('25%');

    fireEvent.submit(screen.getByTestId('input-coupon-code').closest('form'));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'PROMO25',
        discount_percent: 25,
      })
    );
  });

  it('blocks submission and shows validation error when slider is at 0%', () => {
    const onSave = vi.fn();
    render(
      <CouponFormModal
        isOpen={true}
        onClose={vi.fn()}
        onSave={onSave}
        products={[]}
      />
    );

    fireEvent.change(screen.getByTestId('input-coupon-code'), { target: { value: 'ZERO' } });
    fireEvent.change(screen.getByTestId('input-coupon-discount'), { target: { value: '0' } });

    fireEvent.submit(screen.getByTestId('input-coupon-code').closest('form'));

    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByText(/Selecione um desconto entre 1% e 100%/i)).toBeInTheDocument();
  });
});
