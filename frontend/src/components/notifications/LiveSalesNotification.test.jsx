import React from 'react';
import { render, screen, act, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import LiveSalesNotification from './LiveSalesNotification';
import * as salesApi from '../sales/salesApi';
import { soundEffects } from '../../services/soundEffects';
import * as pushService from '../../services/pushNotificationService';

describe('LiveSalesNotification Component', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.setItem('auth_token', 'valid-mock-token');
    vi.spyOn(soundEffects, 'playSoundByCode').mockImplementation(() => {});
    vi.spyOn(soundEffects, 'playCustomSound').mockImplementation(() => {});
    vi.spyOn(pushService, 'showSalesNotification').mockResolvedValue(true);
  });

  afterEach(() => {
    localStorage.clear();
    vi.clearAllTimers();
  });

  it('initializes cursor on first mount without displaying old sales', async () => {
    vi.spyOn(salesApi, 'fetchRecentPaidSalesApi').mockResolvedValueOnce({
      max_id: 50,
      sales: [],
    });

    render(<LiveSalesNotification />);

    await act(async () => {
      await Promise.resolve();
    });

    expect(salesApi.fetchRecentPaidSalesApi).toHaveBeenCalledWith(null, 10);
    expect(screen.queryByTestId('live-sales-container')).toBeNull();
  });

  it('renders sale card, plays sound and triggers push notification when new sale arrives', async () => {
    vi.useFakeTimers();

    // 1ª chamada: cursor init
    vi.spyOn(salesApi, 'fetchRecentPaidSalesApi')
      .mockResolvedValueOnce({
        max_id: 10,
        sales: [],
      })
      // 2ª chamada: nova venda
      .mockResolvedValueOnce({
        max_id: 11,
        sales: [
          {
            id: 11,
            order_code: 'ORD-1111',
            product_name: 'Mentoria Exclusiva',
            customer_name: 'Carlos Santos',
            amount_brl: 497.0,
            payment_method: 'pix',
            sales_sound: 'chaching',
          },
        ],
      });

    render(<LiveSalesNotification />);

    // Roda 1ª chamada
    await act(async () => {
      await Promise.resolve();
    });

    // Avança 8 segundos para disparar o próximo polling
    await act(async () => {
      vi.advanceTimersByTime(8000);
    });

    expect(soundEffects.playSoundByCode).toHaveBeenCalledWith('chaching');
    expect(pushService.showSalesNotification).toHaveBeenCalled();

    expect(screen.getByTestId('live-sales-container')).toBeInTheDocument();
    expect(screen.getByText('Mentoria Exclusiva')).toBeInTheDocument();
    expect(screen.getByText('Carlos Santos')).toBeInTheDocument();
    expect(screen.getByText('VENDA APROVADA!')).toBeInTheDocument();

    // Fechar notificação manualmente
    const closeBtn = screen.getByTestId('close-live-sale-btn');
    fireEvent.click(closeBtn);

    expect(screen.queryByText('Mentoria Exclusiva')).toBeNull();

    vi.useRealTimers();
  });

  it('plays custom sound URL if sale has custom sales_sound', async () => {
    vi.useFakeTimers();

    vi.spyOn(salesApi, 'fetchRecentPaidSalesApi')
      .mockResolvedValueOnce({ max_id: 20, sales: [] })
      .mockResolvedValueOnce({
        max_id: 21,
        sales: [
          {
            id: 21,
            product_name: 'E-book Cripto',
            amount_brl: 97.0,
            customer_name: 'Ana Silva',
            sales_sound: 'custom',
            sales_sound_url: 'https://example.com/audio.mp3',
            payment_method: 'crypto',
          },
        ],
      });

    render(<LiveSalesNotification />);

    await act(async () => {
      await Promise.resolve();
    });

    await act(async () => {
      vi.advanceTimersByTime(8000);
    });

    expect(soundEffects.playCustomSound).toHaveBeenCalledWith('https://example.com/audio.mp3');

    vi.useRealTimers();
  });
});
