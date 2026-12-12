import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fetchInvoices } from './fiscalApi';

describe('fiscalApi - cabeçalho de autenticação', () => {
  let fetchSpy;

  beforeEach(() => {
    localStorage.clear();
    fetchSpy = vi.spyOn(global, 'fetch').mockImplementation(() =>
      Promise.resolve({ ok: true, json: () => Promise.resolve({ items: [] }) })
    );
  });

  afterEach(() => {
    localStorage.clear();
    fetchSpy.mockRestore();
  });

  it('envia o token salvo em auth_token (evita 401 e logout involuntário)', async () => {
    localStorage.setItem('auth_token', 'jwt-valido');
    await fetchInvoices();
    const [, options] = fetchSpy.mock.calls[0];
    expect(options.headers.Authorization).toBe('Bearer jwt-valido');
  });

  it('não envia Authorization quando não há token', async () => {
    await fetchInvoices();
    const [, options] = fetchSpy.mock.calls[0];
    expect(options.headers.Authorization).toBeUndefined();
  });
});
