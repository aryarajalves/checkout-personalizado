import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ProductSoundModal from './ProductSoundModal';
import * as productApi from './productApi';
import { soundEffects } from '../../services/soundEffects';
import { ToastProvider } from '../../context/ToastContext';

describe('ProductSoundModal Component', () => {
  const mockProduct = {
    id: 10,
    name: 'Formação Expert Black',
    sales_sound: 'chaching',
    sales_sound_url: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(soundEffects, 'playChaching').mockImplementation(() => {});
    vi.spyOn(soundEffects, 'playSoundByCode').mockImplementation(() => {});
    vi.spyOn(soundEffects, 'playCustomSound').mockImplementation(() => {});
    vi.spyOn(productApi, 'updateProductApi').mockResolvedValue({
      ...mockProduct,
      sales_sound: 'coins',
    });
  });

  it('não renderiza quando isOpen é false', () => {
    render(
      <ToastProvider>
        <ProductSoundModal
          isOpen={false}
          product={mockProduct}
          onClose={vi.fn()}
        />
      </ToastProvider>
    );

    expect(screen.queryByTestId('product-sound-modal')).not.toBeInTheDocument();
  });

  it('renderiza os dados do produto quando aberto', () => {
    render(
      <ToastProvider>
        <ProductSoundModal
          isOpen={true}
          product={mockProduct}
          onClose={vi.fn()}
        />
      </ToastProvider>
    );

    expect(screen.getByTestId('product-sound-modal')).toBeInTheDocument();
    expect(screen.getByText(/Formação Expert Black/i)).toBeInTheDocument();
    expect(screen.getByTestId('product-sound-select')).toHaveValue('chaching');
  });

  it('permite testar a prévia do som selecionado', () => {
    render(
      <ToastProvider>
        <ProductSoundModal
          isOpen={true}
          product={mockProduct}
          onClose={vi.fn()}
        />
      </ToastProvider>
    );

    fireEvent.change(screen.getByTestId('product-sound-select'), {
      target: { value: 'fanfare' },
    });

    fireEvent.click(screen.getByTestId('test-product-sound-btn'));
    expect(soundEffects.playSoundByCode).toHaveBeenCalledWith('fanfare');
  });

  it('exibe o upload de áudio quando selecionado Custom e valida se URL estiver vazia', async () => {
    render(
      <ToastProvider>
        <ProductSoundModal
          isOpen={true}
          product={mockProduct}
          onClose={vi.fn()}
        />
      </ToastProvider>
    );

    fireEvent.change(screen.getByTestId('product-sound-select'), {
      target: { value: 'custom' },
    });

    expect(screen.getByTestId('custom-audio-upload-section')).toBeInTheDocument();

    // Tenta salvar sem URL de áudio
    fireEvent.click(screen.getByTestId('save-product-sound-btn'));
    expect(productApi.updateProductApi).not.toHaveBeenCalled();
  });

  it('salva com sucesso o novo som de venda do produto', async () => {
    const handleClose = vi.fn();
    const handleUpdated = vi.fn();

    render(
      <ToastProvider>
        <ProductSoundModal
          isOpen={true}
          product={mockProduct}
          onClose={handleClose}
          onSoundUpdated={handleUpdated}
        />
      </ToastProvider>
    );

    fireEvent.change(screen.getByTestId('product-sound-select'), {
      target: { value: 'coins' },
    });

    fireEvent.click(screen.getByTestId('save-product-sound-btn'));

    await waitFor(() => {
      expect(productApi.updateProductApi).toHaveBeenCalledWith(10, {
        sales_sound: 'coins',
        sales_sound_url: null,
      });
      expect(handleClose).toHaveBeenCalled();
      expect(handleUpdated).toHaveBeenCalled();
    });
  });

  it('fecha o modal ao clicar no botão fechar', () => {
    const handleClose = vi.fn();

    render(
      <ToastProvider>
        <ProductSoundModal
          isOpen={true}
          product={mockProduct}
          onClose={handleClose}
        />
      </ToastProvider>
    );

    fireEvent.click(screen.getByTestId('close-sound-modal-btn'));
    expect(handleClose).toHaveBeenCalledTimes(1);
  });
});
