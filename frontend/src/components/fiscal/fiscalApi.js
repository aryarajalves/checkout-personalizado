const API_URL = import.meta.env.VITE_API_URL || '';

function getHeaders() {
  const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

export async function fetchFiscalSettings() {
  const res = await fetch(`${API_URL}/api/v1/fiscal/settings`, {
    headers: getHeaders()
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Falha ao carregar configurações fiscais.');
  }
  return res.json();
}

export async function updateFiscalSettings(payload) {
  const res = await fetch(`${API_URL}/api/v1/fiscal/settings`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Falha ao salvar configurações fiscais.');
  }
  return res.json();
}

export async function fetchInvoices({ status = '', search = '', page = 1, pageSize = 20 } = {}) {
  const params = new URLSearchParams();
  if (status) params.append('status', status);
  if (search) params.append('search', search);
  params.append('page', page);
  params.append('page_size', pageSize);

  const res = await fetch(`${API_URL}/api/v1/fiscal/invoices?${params.toString()}`, {
    headers: getHeaders()
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Falha ao listar notas fiscais.');
  }
  return res.json();
}

export async function manuallyIssueInvoice(invoiceId) {
  const res = await fetch(`${API_URL}/api/v1/fiscal/invoices/${invoiceId}/issue-now`, {
    method: 'POST',
    headers: getHeaders()
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Falha ao emitir nota fiscal imediatamente.');
  }
  return res.json();
}

export async function cancelInvoice(invoiceId) {
  const res = await fetch(`${API_URL}/api/v1/fiscal/invoices/${invoiceId}/cancel`, {
    method: 'POST',
    headers: getHeaders()
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Falha ao cancelar nota fiscal.');
  }
  return res.json();
}

export async function processScheduledInvoices() {
  const res = await fetch(`${API_URL}/api/v1/fiscal/process-scheduled`, {
    method: 'POST',
    headers: getHeaders()
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Falha ao processar notas agendadas.');
  }
  return res.json();
}

export async function testFiscalConnection() {
  const res = await fetch(`${API_URL}/api/v1/fiscal/test-connection`, {
    method: 'POST',
    headers: getHeaders()
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Falha ao testar conexão.');
  }
  return res.json();
}
