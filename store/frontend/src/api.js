const base = (import.meta.env?.VITE_API_BASE || '/api').replace(/\/$/, '');

export async function request(path, { method = 'GET', body, token, signal } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = 'Bearer ' + token;
  const response = await fetch(base + path, {
    method, headers, signal, body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(typeof data.detail === 'string' ? data.detail : 'Request failed (' + response.status + ')');
  }
  return response.json();
}

export function products({ q = '', category = '', signal } = {}) {
  return request('/products?' + new URLSearchParams({ q, category }), { signal });
}
