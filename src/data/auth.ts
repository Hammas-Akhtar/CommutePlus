const accountsKey = 'commuteplus-accounts-v1';
const sessionKey = 'commuteplus-session-v1';
const sessionLifetime = 30 * 24 * 60 * 60 * 1000;

export type Account = {
  id: string;
  name: string;
  email: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
};
export type PublicUser = Pick<Account, 'id' | 'name' | 'email' | 'createdAt'>;
type Session = { userId: string; createdAt: number };
type AuthSnapshot = { user: PublicUser | null; ready: boolean };

let snapshot: AuthSnapshot | undefined;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach(listener => listener());
const parse = <T,>(raw: string | null): T | null => {
  if (!raw) return null;
  try { return JSON.parse(raw) as T; } catch { return null; }
};
function listAccounts() {
  const parsed = parse<unknown>(localStorage.getItem(accountsKey));
  return Array.isArray(parsed) ? parsed.filter((item): item is Account =>
    !!item && typeof item.id === 'string' && typeof item.name === 'string' &&
    typeof item.email === 'string' && typeof item.salt === 'string' &&
    typeof item.passwordHash === 'string' && typeof item.createdAt === 'string') : [];
}
function clean(user: Account): PublicUser {
  return { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt };
}
export function getAuthSnapshot(): AuthSnapshot {
  if (snapshot) return snapshot;
  try {
    const session = parse<Session>(localStorage.getItem(sessionKey));
    if (!session || typeof session.userId !== 'string' || !Number.isFinite(session.createdAt) ||
      Date.now() - session.createdAt > sessionLifetime || session.createdAt > Date.now() + 60_000) {
      if (session) localStorage.removeItem(sessionKey);
      snapshot = { user: null, ready: true };
      return snapshot;
    }
    const account = listAccounts().find(item => item.id === session.userId);
    if (!account) localStorage.removeItem(sessionKey);
    snapshot = { user: account ? clean(account) : null, ready: true };
  } catch { snapshot = { user: null, ready: true }; }
  return snapshot;
}
export const subscribeAuth = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
function refresh() {
  snapshot = undefined;
  getAuthSnapshot();
  notify();
}
if (typeof window !== 'undefined') {
  window.addEventListener('storage', event => {
    if (!event.key || event.key === sessionKey || event.key === accountsKey) refresh();
  });
  window.addEventListener('cp-auth-change', refresh);
}
function publish(user: PublicUser | null) {
  snapshot = { user, ready: true };
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('cp-auth-change'));
  else notify();
}

export function validateSignup(name: string, email: string, password: string, confirmation: string) {
  if (!name.trim() || !email.trim() || !password || !confirmation) return 'Complete every field to continue.';
  if (name.trim().length < 2 || name.trim().length > 80) return 'Enter a name between 2 and 80 characters.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Enter a valid email address.';
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Use at least 8 characters with a letter and a number.';
  }
  if (password !== confirmation) return 'The passwords do not match.';
  return '';
}
export function validateLogin(email: string, password: string) {
  if (!email.trim() || !password) return 'Enter your email and password.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Enter a valid email address.';
  return '';
}
async function hashPassword(password: string, salt: Uint8Array) {
  if (!globalThis.crypto?.subtle) throw new Error('Secure password storage is unavailable in this browser.');
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: Uint8Array.from(salt), iterations: 210_000, hash: 'SHA-256' }, material, 256);
  return Array.from(new Uint8Array(bits), byte => byte.toString(16).padStart(2, '0')).join('');
}
function bytesToHex(bytes: Uint8Array) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}
function hexToBytes(hex: string) {
  if (!/^(?:[\da-f]{2})+$/i.test(hex)) return null;
  return Uint8Array.from(hex.match(/.{2}/g)!, pair => Number.parseInt(pair, 16));
}
export async function signup(name: string, email: string, password: string, confirmation: string) {
  const invalid = validateSignup(name, email, password, confirmation);
  if (invalid) throw new Error(invalid);
  const normalized = email.trim().toLowerCase();
  if (listAccounts().some(account => account.email === normalized)) throw new Error('An account with this email already exists.');
  if (!globalThis.crypto?.getRandomValues) throw new Error('Secure password storage is unavailable in this browser.');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const account: Account = {
    id: crypto.randomUUID(), name: name.trim(), email: normalized, salt: bytesToHex(salt),
    passwordHash: await hashPassword(password, salt), createdAt: new Date().toISOString(),
  };
  const latest = listAccounts();
  if (latest.some(item => item.email === normalized)) throw new Error('An account with this email already exists.');
  localStorage.setItem(accountsKey, JSON.stringify([...latest, account]));
  const session = { userId: account.id, createdAt: Date.now() } satisfies Session;
  localStorage.setItem(sessionKey, JSON.stringify(session));
  publish(clean(account));
  return clean(account);
}
export async function login(email: string, password: string) {
  const invalid = validateLogin(email, password);
  if (invalid) throw new Error(invalid);
  const account = listAccounts().find(item => item.email === email.trim().toLowerCase());
  const salt = account && hexToBytes(account.salt);
  const expected = salt && account ? await hashPassword(password, salt) : '';
  if (!account || !salt || expected !== account.passwordHash) throw new Error('Email or password is incorrect.');
  localStorage.setItem(sessionKey, JSON.stringify({ userId: account.id, createdAt: Date.now() } satisfies Session));
  publish(clean(account));
  return clean(account);
}
export function logout() {
  try { localStorage.removeItem(sessionKey); } finally { publish(null); }
}
