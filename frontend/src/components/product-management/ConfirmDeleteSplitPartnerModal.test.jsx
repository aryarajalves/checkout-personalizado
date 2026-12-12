import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import ConfirmDeleteSplitPartnerModal from './ConfirmDeleteSplitPartnerModal';

describe('ConfirmDeleteSplitPartnerModal - Confirmação de Exclusão de Sócio do Split', () => {
  it('não renderiza nada quando isOpen é false', () => {
    const { container } = render(
      <ConfirmDeleteSplitPartnerModal
        isOpen={false}
        partnerName="Aryaraj"
        percentage={10}
        productName="Bússola Astrológica"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renderiza o popup centralizado com nome do sócio, porcentagem e produto', () => {
    render(
      <ConfirmDeleteSplitPartnerModal
        isOpen={true}
        partnerName="Aryaraj"
        percentage={10}
        productName="Bússola Astrológica"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    expect(screen.getByTestId('confirm-delete-split-partner-backdrop')).toBeInTheDocument();
    expect(screen.getByTestId('confirm-delete-split-partner-modal')).toBeInTheDocument();
    expect(screen.getByText('Remover Sócio do Split')).toBeInTheDocument();
    expect(screen.getByTestId('confirm-delete-split-partner-message')).toHaveTextContent('Aryaraj');
    expect(screen.getByTestId('confirm-delete-split-partner-message')).toHaveTextContent('(10%)');
    expect(screen.getByTestId('confirm-delete-split-partner-message')).toHaveTextContent('Bússola Astrológica');
  });

  it('chama onCancel ao clicar no botão Cancelar', () => {
    const onCancelMock = vi.fn();
    render(
      <ConfirmDeleteSplitPartnerModal
        isOpen={true}
        partnerName="Aryaraj"
        percentage={10}
        productName="Bússola Astrológica"
        onConfirm={vi.fn()}
        onCancel={onCancelMock}
      />
    );

    const cancelBtn = screen.getByTestId('cancel-delete-split-partner-btn');
    fireEvent.click(cancelBtn);

    expect(onCancelMock).toHaveBeenCalledTimes(1);
  });

  it('chama onConfirm ao clicar no botão de confirmação de exclusão', () => {
    const onConfirmMock = vi.fn();
    render(
      <ConfirmDeleteSplitPartnerModal
        isOpen={true}
        partnerName="Aryaraj"
        percentage={10}
        productName="Bússola Astrológica"
        onConfirm={onConfirmMock}
        onCancel={vi.fn()}
      />
    );

    const confirmBtn = screen.getByTestId('confirm-delete-split-partner-btn');
    fireEvent.click(confirmBtn);

    expect(onConfirmMock).toHaveBeenCalledTimes(1);
  });

  it('exibe estado de carregamento quando loading for true', () => {
    render(
      <ConfirmDeleteSplitPartnerModal
        isOpen={true}
        partnerName="Aryaraj"
        percentage={10}
        loading={true}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    expect(screen.getByText('Removendo...')).toBeInTheDocument();
    expect(screen.getByTestId('confirm-delete-split-partner-btn')).toBeDisabled();
    expect(screen.getByTestId('cancel-delete-split-partner-btn')).toBeDisabled();
  });
});
