function getAuthHeaders() {
  const token = localStorage.getItem('auth_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export async function fetchAchievementsSummaryApi() {
  const res = await fetch('/api/v1/achievements', {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.detail || 'Falha ao carregar conquistas AuraPay.');
  }
  return res.json();
}

export async function fetchSoundSettingsApi() {
  const res = await fetch('/api/v1/achievements/settings', {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.detail || 'Falha ao carregar configurações de som.');
  }
  return res.json();
}

export async function updateSoundSettingsApi(settingsData) {
  const res = await fetch('/api/v1/achievements/settings', {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(settingsData),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.detail || 'Falha ao salvar configurações de som.');
  }
  return res.json();
}

export async function fetchSaleSoundTriggerApi(productId = null) {
  const url = productId ? `/api/v1/achievements/sale-sound?product_id=${productId}` : '/api/v1/achievements/sale-sound';
  const res = await fetch(url, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    return { sound_code: 'chaching', sound_url: null };
  }
  return res.json();
}
