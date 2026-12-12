/**
 * Camada de comunicação com a API de Telemetria e Alertas de Pool de Conexões do PostgreSQL.
 */
function getAuthHeaders() {
  const token = localStorage.getItem('token') || localStorage.getItem('auth_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export async function fetchDatabasePoolTelemetryApi() {
  const res = await fetch('/api/v1/system/database-pool', {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.detail || 'Falha ao carregar telemetria do pool de conexões.');
  }
  return res.json();
}

export async function updateDatabasePoolSettingsApi(payload) {
  const res = await fetch('/api/v1/system/database-pool/settings', {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.detail || 'Falha ao salvar configurações de alerta do pool.');
  }
  return res.json();
}

export async function testDatabasePoolWebhookApi(webhookUrl) {
  const res = await fetch('/api/v1/system/database-pool/test-webhook', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ webhook_url: webhookUrl }),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.detail || 'Falha ao testar webhook.');
  }
  return res.json();
}

/**
 * Formata datas garantindo o fuso horário oficial de Brasília (BRT / UTC-3).
 */
export function formatBrasiliaDate(dateVal) {
  if (!dateVal || dateVal === 'Aguardando picos' || dateVal === 'Nenhum pico registrado hoje') {
    return dateVal || 'Aguardando picos';
  }
  if (typeof dateVal === 'string' && /^\d{2}\/\d{2}\/\d{4}/.test(dateVal)) {
    return dateVal;
  }
  try {
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return String(dateVal);
    return d.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  } catch {
    return String(dateVal);
  }
}
