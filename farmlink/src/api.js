// One place that talks to the backend. Every page uses api(...)
const BASE = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '' : 'http://localhost:4000');

export function getSession() {
  try {
    return JSON.parse(localStorage.getItem('farmlinkUser'));
  } catch {
    return null;
  }
}

// Example: api('/farmer/listings')   or   api('/orders', { method: 'POST', body: { listing_id: 1, quantity_kg: 10 } })
export async function api(path, { method = 'GET', body } = {}) {
  const session = getSession();
  let res;
  try {
    res = await fetch(BASE + '/api' + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(session && session.token ? { Authorization: 'Bearer ' + session.token } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Cannot reach the server. Is the backend running on port 5000?');
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const message = (data && data.message) || 'Request failed';
    // Expired login or blocked account: log out and go to the home page
    if (session && (res.status === 401 || (res.status === 403 && /blocked/i.test(message)))) {
      localStorage.removeItem('farmlinkUser');
      window.location.href = '/';
    }
    throw new Error(message);
  }
  return data;
}

// MySQL sends numbers like 24.50 as text. These helpers make them real numbers.
export const num = (v) => Number(v);
export const showDate = (v) => (v ? new Date(v).toLocaleDateString('en-GB') : '-');
