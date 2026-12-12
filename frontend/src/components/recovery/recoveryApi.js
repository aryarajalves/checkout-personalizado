/**
 * Camada de API para o Sistema de Recuperação de Vendas e Captura de Leads.
 */

function getAuthHeaders() {
  const token = localStorage.getItem('auth_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export async function fetchRecoveryStatsApi() {
  const res = await fetch('/api/v1/recovery/stats', {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.detail || 'Falha ao carregar métricas de recuperação.');
  }
  return res.json();
}

export async function fetchAbandonedCartsApi({ productId, status, search, limit = 20, offset = 0 } = {}) {
  const params = new URLSearchParams();
  if (productId) params.append('product_id', productId);
  if (status && status !== 'all') params.append('status', status);
  if (search) params.append('search', search);
  params.append('limit', limit);
  params.append('offset', offset);

  const res = await fetch(`/api/v1/recovery/abandoned-carts?${params.toString()}`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.detail || 'Falha ao carregar carrinhos abandonados.');
  }

  const totalHeader = res.headers && typeof res.headers.get === 'function'
    ? res.headers.get('X-Total-Count')
    : null;
  const items = await res.json();
  const total = totalHeader !== null ? parseInt(totalHeader, 10) : (Array.isArray(items) ? items.length : 0);
  return { items, total };
}

export async function deleteAbandonedCartApi(cartId) {
  const res = await fetch(`/api/v1/recovery/abandoned-carts/${cartId}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.detail || 'Falha ao excluir carrinho abandonado.');
  }
  return res.json();
}

export async function bulkDeleteAbandonedCartsApi(cartIds) {
  const res = await fetch('/api/v1/recovery/abandoned-carts/bulk-delete', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ cart_ids: cartIds }),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.detail || 'Falha ao excluir carrinhos em massa.');
  }
  return res.json();
}

export async function updateAbandonedCartApi(cartId, data) {
  const res = await fetch(`/api/v1/recovery/abandoned-carts/${cartId}`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.detail || 'Falha ao atualizar carrinho.');
  }
  return res.json();
}

export async function fetchPendingPixApi({ productId, status = 'pending', search, limit = 20, offset = 0 } = {}) {
  const params = new URLSearchParams();
  if (productId) params.append('product_id', productId);
  if (status) params.append('status', status);
  if (search) params.append('search', search);
  params.append('limit', limit);
  params.append('offset', offset);

  const res = await fetch(`/api/v1/recovery/pending-pix?${params.toString()}`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.detail || 'Falha ao carregar pedidos Pix pendentes.');
  }

  const totalHeader = res.headers && typeof res.headers.get === 'function'
    ? res.headers.get('X-Total-Count')
    : null;
  const items = await res.json();
  const total = totalHeader !== null ? parseInt(totalHeader, 10) : (Array.isArray(items) ? items.length : 0);
  return { items, total };
}

export async function resendAbandonedWebhookApi(cartId) {
  const res = await fetch(`/api/v1/recovery/abandoned-carts/${cartId}/resend-webhook`, {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.detail || 'Falha ao reenviar webhook de abandono.');
  }
  return res.json();
}

export async function captureLeadApi(payload) {
  const res = await fetch('/api/v1/checkout/capture-lead', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.detail || 'Falha ao capturar lead.');
  }
  return res.json();
}

export async function deletePixOrderApi(orderId) {
  const res = await fetch(`/api/v1/sales/orders/${orderId}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.detail || 'Falha ao excluir pedido Pix.');
  }
  return res.json();
}

export async function bulkDeletePixOrdersApi(orderIds) {
  const res = await fetch('/api/v1/sales/orders/bulk-delete', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ order_ids: orderIds }),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.detail || 'Falha ao excluir pedidos Pix em massa.');
  }
  return res.json();
}
