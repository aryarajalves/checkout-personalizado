import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import CreateUserModal from './CreateUserModal';

describe('CreateUserModal Component', () => {
  it('blocks weak password and submits when all 5 password rules are satisfied', async () => {
    const onCreateUser = vi.fn().mockResolvedValue({ id: 10, name: 'Ana Paula' });
    render(<CreateUserModal isOpen={true} onClose={vi.fn()} onCreateUser={onCreateUser} />);

    fireEvent.change(screen.getByTestId('input-create-user-name'), { target: { value: 'Ana Paula' } });
    fireEvent.change(screen.getByTestId('input-create-user-email'), { target: { value: 'ana@empresa.com' } });
    fireEvent.change(screen.getByTestId('input-create-user-password'), { target: { value: '123456' } });

    fireEvent.click(screen.getByTestId('submit-create-user-btn'));
    expect(screen.getByTestId('create-user-error')).toBeInTheDocument();
    expect(onCreateUser).not.toHaveBeenCalled();

    fireEvent.change(screen.getByTestId('input-create-user-password'), { target: { value: 'SenhaForte@2026' } });
    fireEvent.click(screen.getByTestId('submit-create-user-btn'));

    await waitFor(() => {
      expect(onCreateUser).toHaveBeenCalledWith({
        name: 'Ana Paula',
        email: 'ana@empresa.com',
        phone: null,
        role: 'user',
        password: 'SenhaForte@2026',
      });
    });
  });

  it('does not close on backdrop click and closes on ESC', () => {
    const onClose = vi.fn();
    render(<CreateUserModal isOpen={true} onClose={onClose} onCreateUser={vi.fn()} />);

    fireEvent.click(screen.getByTestId('create-user-modal'));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
