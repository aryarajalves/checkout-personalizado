/**
 * Camada de API para Gerenciamento e Rastreamento de Testes A/B de Checkout e Ofertas.
 */

function getAuthHeaders() {
  const token = localStorage.getItem('auth_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function extractErrorMessage(error, defaultMsg) {
  if (!error) return defaultMsg;
  if (typeof error.detail === 'string') return error.detail;
  if (Array.isArray(error.detail)) {
    return error.detail
      .map((item) => {
        if (typeof item === 'string') return item;
        const field = item.loc && item.loc.length ? item.loc[item.loc.length - 1] : '';
        return field ? `${field}: ${item.msg}` : item.msg;
      })
      .filter(Boolean)
      .join(' | ') || defaultMsg;
  }
  if (typeof error.message === 'string') return error.message;
  return defaultMsg;
}

export async function fetchProductABTestApi(productId) {
  const res = await fetch(`/api/v1/ab-tests/product/${productId}`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(extractErrorMessage(error, 'Falha ao buscar teste A/B do produto.'));
  }
  return res.json();
}

export async function createProductABTestApi(productId, payload) {
  const res = await fetch(`/api/v1/ab-tests/product/${productId}`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(extractErrorMessage(error, 'Falha ao criar teste A/B.'));
  }
  return res.json();
}

export async function updateABTestApi(testId, payload) {
  const res = await fetch(`/api/v1/ab-tests/${testId}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(extractErrorMessage(error, 'Falha ao atualizar teste A/B.'));
  }
  return res.json();
}

export async function deleteABTestApi(testId) {
  const res = await fetch(`/api/v1/ab-tests/${testId}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(extractErrorMessage(error, 'Falha ao excluir teste A/B.'));
  }
  return res.json();
}

export async function trackABTestEventApi(testId, variant, eventType) {
  try {
    const res = await fetch('/api/v1/ab-tests/track-event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        test_id: testId,
        variant,
        event_type: eventType,
      }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    // Falha silenciosa para não travar o carregamento da página pública
    return null;
  }
}
