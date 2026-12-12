import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import AchievementCelebrationModal from './AchievementCelebrationModal';
import { soundEffects } from '../../services/soundEffects';

describe('AchievementCelebrationModal', () => {
  const mockAchievement = {
    id: 1,
    code: 'revenue_100k',
    title: 'Clube dos 6 Dígitos',
    description: 'Atingir R$ 100.000 em faturamento bruto',
    category: 'revenue',
    tier: 'gold',
    target_value: 100000,
    unlocked: true,
    unlocked_at: '2026-10-20T10:00:00Z',
  };

  it('renders modal with title, description and plays fanfare', () => {
    const playFanfareSpy = vi.spyOn(soundEffects, 'playFanfare').mockImplementation(() => {});

    render(
      <AchievementCelebrationModal
        isOpen={true}
        achievement={mockAchievement}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText('Clube dos 6 Dígitos')).toBeInTheDocument();
    expect(screen.getByText(/Atingir R\$ 100.000 em faturamento bruto/i)).toBeInTheDocument();
    expect(screen.getByTestId('celebration-close-btn')).toBeInTheDocument();
    expect(playFanfareSpy).toHaveBeenCalled();
  });

  it('calls onClose when close button is clicked', () => {
    const onCloseMock = vi.fn();
    render(
      <AchievementCelebrationModal
        isOpen={true}
        achievement={mockAchievement}
        onClose={onCloseMock}
      />
    );

    fireEvent.click(screen.getByTestId('celebration-close-btn'));
    expect(onCloseMock).toHaveBeenCalled();
  });

  it('does not render when isOpen is false', () => {
    render(
      <AchievementCelebrationModal
        isOpen={false}
        achievement={mockAchievement}
        onClose={vi.fn()}
      />
    );

    expect(screen.queryByTestId('achievement-celebration-modal')).not.toBeInTheDocument();
  });
});
