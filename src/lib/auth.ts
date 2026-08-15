export function getStoredUser() {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem('bookmydoctor_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getStoredToken() {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem('bookmydoctor_token');
}

export function setStoredAuth(token: string, user: unknown) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem('bookmydoctor_token', token);
  window.localStorage.setItem('bookmydoctor_user', JSON.stringify(user));
}

export function clearStoredAuth() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem('bookmydoctor_token');
  window.localStorage.removeItem('bookmydoctor_user');
}
