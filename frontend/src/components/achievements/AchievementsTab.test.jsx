import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import AchievementsTab from './AchievementsTab';
import * as achievementApi from './achievementApi';
import * as productApi from '../product-management/productApi';
import { ToastProvider } from '../../context/ToastContext';
import { soundEffects } from '../../services/soundEffects';

describe('AchievementsTab Component', () => {
  const mockSummary = {
    total_gross_revenue: 45000.0,
    total_paid_orders: 120,
    next_tier_progress: {
      current_tier: 'silver',
      current_tier_title: 'Cinco Dígitos (10k)',
      next_tier: 'gold',
      next_tier_title: 'Clube dos 6 Dígitos (100k)',
      current_revenue: 45000.0,
      target_revenue: 100000.0,
      remaining_revenue: 55000.0,
      progress_percent: 45.0,
    },
    daily_metrics: {
      sales_count_today: 8,
      sales_revenue_today: 3200.0,
      daily_sales_target: 5000.0,
      target_reached: false,
    },
    revenue_achievements: [
      { id: 1, code: 'revenue_1k', title: 'Primeiros Passos', description: 'R$ 1.000', tier: 'bronze', target_value: 1000, current_value: 45000, progress_percent: 100, unlocked: true },
      { id: 2, code: 'revenue_10k', title: 'Cinco Dígitos', description: 'R$ 10.000', tier: 'silver', target_value: 10000, current_value: 45000, progress_percent: 100, unlocked: true },
      { id: 3, code: 'revenue_100k', title: 'Clube dos 6 Dígitos', description: 'R$ 100.000', tier: 'gold', target_value: 100000, current_value: 45000, progress_percent: 45, unlocked: false },
    ],
    special_achievements: [
      { id: 6, code: 'first_pix', title: 'O Primeiro Pix Ninguém Esquece', description: '1ª venda Pix', icon: 'pix', target_value: 1, current_value: 1, progress_percent: 100, unlocked: true },
      { id: 7, code: 'bumps_50', title: 'Máquina de Bumps', description: '50 bumps', icon: 'lightning', target_value: 50, current_value: 12, progress_percent: 24, unlocked: false },
    ],
    sound_settings: {
      sales_sound_default: 'chaching',
      daily_sales_target: 5000.0,
      enable_sound: true,
    },
  };

  const mockProducts = [
    {
      id: 1,
      name: 'Curso Master Pro',
      slug: 'curso-master-pro',
      price_brl: 497.0,
      sales_sound: 'chaching',
      sales_sound_url: null,
    },
    {
      id: 2,
      name: 'Mentoria Black',
      slug: 'mentoria-black',
      price_brl: 2500.0,
      sales_sound: 'custom',
      sales_sound_url: '/api/v1/uploads/vendas_som.mp3',
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(achievementApi, 'fetchAchievementsSummaryApi').mockResolvedValue(mockSummary);
    vi.spyOn(achievementApi, 'updateSoundSettingsApi').mockResolvedValue(mockSummary.sound_settings);
    vi.spyOn(productApi, 'fetchProductsApi').mockResolvedValue(mockProducts);
    vi.spyOn(soundEffects, 'playSoundByCode').mockImplementation(() => {});
    vi.spyOn(soundEffects, 'playCustomSound').mockImplementation(() => {});
  });

  it('renders hero banner with gross revenue and tier progress', async () => {
    render(
      <ToastProvider>
        <AchievementsTab />
      </ToastProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('gross-revenue-display')).toHaveTextContent('45.000,00');
    });

    expect(screen.getByText('Cinco Dígitos (10k)')).toBeInTheDocument();
    expect(screen.getByText(/Clube dos 6 Dígitos \(100k\)/i)).toBeInTheDocument();
    expect(screen.getByText('Primeiros Passos')).toBeInTheDocument();
    expect(screen.getByText('O Primeiro Pix Ninguém Esquece')).toBeInTheDocument();
  });

  it('allows testing sound effect', async () => {
    render(
      <ToastProvider>
        <AchievementsTab />
      </ToastProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('test-sound-btn')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('test-sound-btn'));
    expect(soundEffects.playSoundByCode).toHaveBeenCalledWith('chaching');
  });

  it('saves sound settings successfully', async () => {
    render(
      <ToastProvider>
        <AchievementsTab />
      </ToastProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('daily-target-input')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByTestId('daily-target-input'), { target: { value: '8000' } });
    fireEvent.click(screen.getByTestId('save-sound-settings-btn'));

    await waitFor(() => {
      expect(achievementApi.updateSoundSettingsApi).toHaveBeenCalledWith(
        expect.objectContaining({
          daily_sales_target: 8000,
        })
      );
    });
  });

  it('opens celebration modal when clicking on a plaque card', async () => {
    render(
      <ToastProvider>
        <AchievementsTab />
      </ToastProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('plaque-card-revenue_1k')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('plaque-card-revenue_1k'));

    expect(screen.getByTestId('achievement-celebration-modal')).toBeInTheDocument();
    expect(screen.getAllByText('Primeiros Passos').length).toBeGreaterThanOrEqual(2);
  });

  it('exibe a lista de produtos na seção de sons e permite ouvir a prévia de cada um', async () => {
    render(
      <ToastProvider>
        <AchievementsTab />
      </ToastProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Curso Master Pro')).toBeInTheDocument();
      expect(screen.getByText('Mentoria Black')).toBeInTheDocument();
    });

    // Clica para ouvir som do produto 1 (chaching)
    fireEvent.click(screen.getByTestId('test-product-sound-btn-1'));
    expect(soundEffects.playSoundByCode).toHaveBeenCalledWith('chaching');

    // Clica para ouvir som do produto 2 (custom mp3)
    fireEvent.click(screen.getByTestId('test-product-sound-btn-2'));
    expect(soundEffects.playCustomSound).toHaveBeenCalledWith('/api/v1/uploads/vendas_som.mp3');
  });

  it('abre o modal de upload e troca de som do produto ao clicar no botão correspondente', async () => {
    render(
      <ToastProvider>
        <AchievementsTab />
      </ToastProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('open-product-sound-btn-1')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('open-product-sound-btn-1'));

    await waitFor(() => {
      expect(screen.getByTestId('product-sound-modal')).toBeInTheDocument();
      expect(screen.getAllByText('Curso Master Pro').length).toBeGreaterThanOrEqual(1);
    });
  });
});
