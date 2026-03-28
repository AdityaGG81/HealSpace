const BASE_URL = 'http://localhost:5000/api';

async function request(endpoint, options = {}) {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'API request failed');
  return data;
}

// ── Users ─────────────────────────────────────────────────
export const api = {
  /** Fetch all users */
  getUsers: () => request('/users'),

  /** Fetch single user */
  getUser: (id) => request(`/users/${id}`),

  /** POST a completed session to a user record */
  addSession: (userId, sessionData) =>
    request(`/users/${userId}/sessions`, {
      method: 'POST',
      body: JSON.stringify(sessionData),
    }),

  /** PATCH therapist notes / profile fields */
  updateProfile: (userId, fields) =>
    request(`/users/${userId}/profile`, {
      method: 'PATCH',
      body: JSON.stringify(fields),
    }),
};
