// REST client for the Yatrika Express backend.
// Base URL comes from VITE_API_URL (e.g. https://yatrika-api.onrender.com/api). JWT is sent as a Bearer token.
const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');
const TOKEN_KEY = 'yatrika.token';

export const tokenStore = {
  get: () => { try { return localStorage.getItem(TOKEN_KEY); } catch (e) { return null; } },
  set: (t) => { try { localStorage.setItem(TOKEN_KEY, t); } catch (e) { /* storage unavailable */ } },
  clear: () => { try { localStorage.removeItem(TOKEN_KEY); } catch (e) { /* ignore */ } },
};

let onUnauthorized = () => {};
/** AppContext registers a callback here so an expired/invalid JWT logs the user out everywhere. */
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

export class ApiError extends Error {
  constructor(message, status, errors) { super(message); this.status = status; this.errors = errors; }
}

export async function request(path, { method = 'GET', body } = {}) {
  const token = tokenStore.get();
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    throw new ApiError('Cannot reach the Yatrika server. Check your internet connection or try again shortly.', 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // 401 on an authenticated request = expired or revoked session (login failures are handled by the caller)
    if (res.status === 401 && token && !path.startsWith('/auth/login')) onUnauthorized();
    throw new ApiError(data.message || `Request failed (${res.status})`, res.status, data.errors);
  }
  return data;
}

export const api = {
  get: (p) => request(p),
  post: (p, body = {}) => request(p, { method: 'POST', body }),
  put: (p, body) => request(p, { method: 'PUT', body }),
  patch: (p, body) => request(p, { method: 'PATCH', body }),
  del: (p) => request(p, { method: 'DELETE' }),
};
