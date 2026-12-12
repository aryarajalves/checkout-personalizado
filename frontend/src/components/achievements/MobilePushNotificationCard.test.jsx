import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import MobilePushNotificationCard from './MobilePushNotificationCard';
import * as pushService from '../../services/pushNotificationService';
import { soundEffects } from '../../services/soundEffects';
import { ToastProvider } from '../../context/ToastContext';

describe('MobilePushNotificationCard Component', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(soundEffects, 'playSoundByCode').mockImplementation(() => {});
    vi.spyOn(pushService, 'isNotificationSupported').mockReturnValue(true);
  });

  const renderComponent = () => {
    return render(
      <ToastProvider>
        <MobilePushNotificationCard />
      </ToastProvider>
    );
  };

  it('renders pending status and allows requesting notification permission', async () => {
    vi.spyOn(pushService, 'getNotificationPermission').mockReturnValue('default');
    vi.spyOn(pushService, 'requestNotificationPermission').mockResolvedValue('granted');

    renderComponent();

    expect(screen.getByText('Notificações Pendentes')).toBeInTheDocument();
    const activateBtn = screen.getByTestId('request-push-permission-btn');
    expect(activateBtn).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(activateBtn);
    });

    expect(pushService.requestNotificationPermission).toHaveBeenCalled();
    expect(screen.getByText('Notificações Ativadas')).toBeInTheDocument();
    expect(soundEffects.playSoundByCode).toHaveBeenCalledWith('chaching');
  });

  it('renders granted status badge when notifications are already allowed', () => {
    vi.spyOn(pushService, 'getNotificationPermission').mockReturnValue('granted');
    renderComponent();

    expect(screen.getByText('Notificações Ativadas')).toBeInTheDocument();
    expect(screen.queryByTestId('request-push-permission-btn')).toBeNull();
  });

  it('triggers test simulated notification on button click', async () => {
    vi.spyOn(pushService, 'getNotificationPermission').mockReturnValue('granted');
    vi.spyOn(pushService, 'testSimulatedNotification').mockResolvedValue(true);

    renderComponent();

    const testBtn = screen.getByTestId('test-mobile-push-btn');
    await act(async () => {
      fireEvent.click(testBtn);
    });

    expect(pushService.testSimulatedNotification).toHaveBeenCalled();
    expect(soundEffects.playSoundByCode).toHaveBeenCalledWith('chaching');
  });

  it('toggles installation guide on button click', () => {
    renderComponent();

    expect(screen.queryByTestId('pwa-install-guide')).toBeNull();
    const toggleBtn = screen.getByTestId('toggle-install-guide-btn');
    fireEvent.click(toggleBtn);

    expect(screen.getByTestId('pwa-install-guide')).toBeInTheDocument();
    expect(screen.getByText(/No iPhone/)).toBeInTheDocument();
    expect(screen.getByText(/No Android/)).toBeInTheDocument();

    fireEvent.click(toggleBtn);
    expect(screen.queryByTestId('pwa-install-guide')).toBeNull();
  });
});
