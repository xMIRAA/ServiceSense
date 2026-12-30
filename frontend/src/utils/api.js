const TOKEN_KEY = 'expert_engines_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
}

/** Keeps the login token. "Remember me" keeps it after the browser is closed. */
export function saveToken(token, rememberMe = true) {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  if (token) (rememberMe ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
}

/** Calls the backend. Throws an Error with a message that can be shown to the user. */
export async function api(path, { method = 'GET', body } = {}) {
  const token = getToken();
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: {
        ...(body && { 'content-type': 'application/json' }),
        ...(token && { authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error('Cannot reach the server. Please check your internet and try again.');
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok || data === null) {
    const error = new Error(data?.error || 'Something went wrong. Please try again.');
    error.status = res.status;
    throw error;
  }
  return data;
}
