// Lightweight auth client — uses HttpOnly cookies automatically
const AuthAPI = {
  async signup(fullName, email, password) {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName, email, password })
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Signup failed');
    return res.json();
  },

  async login(email, password) {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Login failed');
    return res.json();
  },

  async logout() {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
  },

  async me() {
    const res = await fetch('/api/auth/me', { credentials: 'include' });
    if (!res.ok) return null;
    return res.json();
  }
};

// Simple session helper
async function requireAuth() {
  const user = await AuthAPI.me();
  if (!user) {
    window.location.href = '/login.html';
    return null;
  }
  return user;
}
