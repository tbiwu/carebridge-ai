const TOKEN_KEY = 'carebridge.token';
const API_BASE = String(import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    throw new Error('We could not reach CareBridge. Please try again in a moment.');
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'Something went wrong. Please try again.');
  }
  return data;
}

export const api = {
  login: (email, password) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    }),
  me: () => request('/api/auth/me'),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  patients: () => request('/api/patients'),
  patient: (id) => request(`/api/patients/${id}`),
  instructions: (id) => request(`/api/patients/${id}/instructions`),
  appointments: (id) => request(`/api/patients/${id}/appointments`),
  ask: (patientId, question) =>
    request('/api/assistant/ask', {
      method: 'POST',
      body: JSON.stringify({ patientId, question })
    }),
  history: () => request('/api/history'),
  feedback: (questionId, rating, comment = '') =>
    request('/api/feedback', {
      method: 'POST',
      body: JSON.stringify({ questionId, rating, comment })
    })
};
