/**
 * Serviço de Gerenciamento de PWA e Notificações Push Mobile (Estilo Hotmart / Kiwify)
 */

export const isServiceWorkerSupported = () => {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator;
};

export const isNotificationSupported = () => {
  return typeof window !== 'undefined' && 'Notification' in window;
};

export const registerServiceWorker = async () => {
  if (!isServiceWorkerSupported()) return null;
  try {
    const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    return registration;
  } catch (error) {
    console.warn('Aviso: Falha ao registrar Service Worker do AuraPay:', error);
    return null;
  }
};

export const getNotificationPermission = () => {
  if (!isNotificationSupported()) return 'unsupported';
  return Notification.permission;
};

export const requestNotificationPermission = async () => {
  if (!isNotificationSupported()) return 'unsupported';
  try {
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      await registerServiceWorker();
    }
    return permission;
  } catch (error) {
    console.error('Erro ao solicitar permissão de notificações:', error);
    return 'denied';
  }
};

const formatPaymentMethod = (method) => {
  switch (method) {
    case 'pix':
      return 'Pix';
    case 'credit_card':
      return 'Cartão de Crédito';
    case 'crypto':
      return 'Criptomoeda';
    case 'hybrid_pix_card':
      return 'Pix + Cartão';
    case 'hybrid_two_cards':
      return '2 Cartões';
    default:
      return method || 'Online';
  }
};

export const showSalesNotification = async (sale) => {
  if (!sale || !isNotificationSupported()) return false;
  if (Notification.permission !== 'granted') return false;

  const amountFormatted = Number(sale.amount_brl || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

  const title = `🎉 Venda Aprovada! ${amountFormatted}`;
  const body = `${sale.product_name || 'Produto'} • ${sale.customer_name || 'Cliente'} (${formatPaymentMethod(sale.payment_method)})`;

  // Vibração nativa no celular estilo Hotmart
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    try {
      navigator.vibrate([250, 100, 250, 100, 250]);
    } catch {
      // Ignora erro em navegadores que bloqueiam vibrate
    }
  }

  try {
    let registration = null;
    if (isServiceWorkerSupported()) {
      registration = await navigator.serviceWorker.ready.catch(() => null);
    }

    if (registration && typeof registration.showNotification === 'function') {
      await registration.showNotification(title, {
        body,
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        tag: `aurapay-sale-${sale.id || Date.now()}`,
        renotify: true,
        data: { url: '/' },
      });
      return true;
    }

    // Fallback nativo Notification API
    new Notification(title, {
      body,
      icon: '/icon-192.png',
      tag: `aurapay-sale-${sale.id || Date.now()}`,
    });
    return true;
  } catch (err) {
    console.warn('Erro ao disparar notificação push no dispositivo:', err);
    return false;
  }
};

export const testSimulatedNotification = async () => {
  const simulatedSale = {
    id: Date.now(),
    amount_brl: 297.0,
    product_name: 'Mentoria Premium AuraPay',
    customer_name: 'Ary Araújo',
    payment_method: 'pix',
  };
  return await showSalesNotification(simulatedSale);
};
