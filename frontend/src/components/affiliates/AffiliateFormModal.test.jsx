import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AffiliateFormModal from './AffiliateFormModal';

describe('AffiliateFormModal Component', () => {
  const mockUsers = [
    { id: 1, name: 'Super Admin', email: 'super@admin.com', pix_key: '11122233344', pix_key_type: 'cpf' },
    { id: 2, name: 'Hokage Silva', email: 'hokage@crypto.com', pix_key: '' },
    { id: 3, name: 'Aryaraj Dev', email: 'aryaraj@dev.com', pix_key: '' },
  ];

  beforeEach(() => {
    vi.restoreAllMocks();
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockUsers,
    });
  });

  it('filters users by typing name or email and selects user on click', async () => {
    const onSubmit = vi.fn();
    render(
      <AffiliateFormModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={onSubmit}
      />
    );

    const searchInput = screen.getByTestId('input-search-affiliate-user');
    fireEvent.focus(searchInput);

    await waitFor(() => {
      expect(screen.getByTestId('affiliate-user-option-1')).toBeInTheDocument();
      expect(screen.getByTestId('affiliate-user-option-2')).toBeInTheDocument();
      expect(screen.getByTestId('affiliate-user-option-3')).toBeInTheDocument();
    });

    fireEvent.change(searchInput, { target: { value: 'Hokage' } });

    expect(screen.queryByTestId('affiliate-user-option-1')).not.toBeInTheDocument();
    expect(screen.getByTestId('affiliate-user-option-2')).toBeInTheDocument();
    expect(screen.queryByTestId('affiliate-user-option-3')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('affiliate-user-option-2'));

    expect(searchInput).toHaveValue('Hokage Silva (hokage@crypto.com)');
    expect(screen.getByTestId('affiliate-user-preview')).toHaveTextContent('Hokage Silva');
    expect(screen.queryByTestId('affiliate-user-dropdown')).not.toBeInTheDocument();
  });
});
