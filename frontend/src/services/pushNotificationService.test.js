import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as pushService from './pushNotificationService';

describe('pushNotificationService', () => {
  const originalNotification = window.Notification;
  const originalServiceWorker = navigator.serviceWorker;
  const originalVibrate = navigator.vibrate;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    window.Notification = originalNotification;
  });

  it('detects service worker and notification support correctly', () => {
    expect(typeof pushService.isServiceWorkerSupported()).toBe('boolean');
    expect(typeof pushService.isNotificationSupported()).toBe('boolean');
  });

  it('returns current notification permission', () => {
    window.Notification = { permission: 'granted' };
    expect(pushService.getNotificationPermission()).toBe('granted');

    window.Notification = { permission: 'denied' };
    expect(pushService.getNotificationPermission()).toBe('denied');
  });

  it('requests notification permission and registers service worker when granted', async () => {
    const requestPermissionMock = vi.fn().mockResolvedValue('granted');
    window.Notification = {
      permission: 'default',
      requestPermission: requestPermissionMock,
    };

    const regMock = { scope: '/' };
    Object.defineProperty(navigator, 'serviceWorker', {
      value: {
        register: vi.fn().mockResolvedValue(regMock),
        ready: Promise.resolve(regMock),
      },
      writable: true,
      configurable: true,
    });

    const result = await pushService.requestNotificationPermission();
    expect(result).toBe('granted');
    expect(requestPermissionMock).toHaveBeenCalled();
  });

  it('shows sales notification and vibrates device when permission is granted', async () => {
    const showNotificationMock = vi.fn().mockResolvedValue(undefined);
    const readyMock = {
      showNotification: showNotificationMock,
    };

    window.Notification = { permission: 'granted' };
    const vibrateMock = vi.fn();
    navigator.vibrate = vibrateMock;

    Object.defineProperty(navigator, 'serviceWorker', {
      value: {
        ready: Promise.resolve(readyMock),
      },
      writable: true,
      configurable: true,
    });

    const sale = {
      id: 99,
      amount_brl: 197.5,
      product_name: 'Curso Avançado',
      customer_name: 'Maria Oliveira',
      payment_method: 'pix',
    };

    const sent = await pushService.showSalesNotification(sale);
    expect(sent).toBe(true);
    expect(vibrateMock).toHaveBeenCalledWith([250, 100, 250, 100, 250]);
    expect(showNotificationMock).toHaveBeenCalled();
    const [title, options] = showNotificationMock.mock.calls[0];
    expect(title).toContain('Venda Aprovada!');
    expect(title).toContain('197,50');
    expect(options.body).toContain('Curso Avançado');
    expect(options.body).toContain('Maria Oliveira');
    expect(options.body).toContain('Pix');
  });

  it('returns false if permission is not granted', async () => {
    window.Notification = { permission: 'denied' };
    const sent = await pushService.showSalesNotification({ id: 1, amount_brl: 50 });
    expect(sent).toBe(false);
  });

  it('runs testSimulatedNotification successfully', async () => {
    window.Notification = { permission: 'granted' };
    const showNotificationMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'serviceWorker', {
      value: {
        ready: Promise.resolve({ showNotification: showNotificationMock }),
      },
      writable: true,
      configurable: true,
    });

    const result = await pushService.testSimulatedNotification();
    expect(result).toBe(true);
  });
});
