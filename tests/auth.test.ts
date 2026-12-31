import test from 'node:test';
import assert from 'node:assert/strict';
import { getAuthSnapshot, login, logout, signup, validateLogin, validateSignup } from '../src/data/auth.ts';

test('local signup stores a unique salt and password hash, prevents duplicates, and creates a session', async () => {
  const values = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  } });
  Object.defineProperty(globalThis, 'window', { configurable: true, value: {
    dispatchEvent: () => true,
    addEventListener: () => {},
  } });

  assert.equal(validateSignup('', 'a@example.com', 'password1', 'password1') !== '', true);
  assert.equal(validateSignup('A', 'a@example.com', 'password1', 'password1') !== '', true);
  assert.equal(validateSignup('Alex', 'invalid', 'password1', 'password1') !== '', true);
  assert.equal(validateSignup('Alex', 'a@example.com', 'short', 'short') !== '', true);
  assert.equal(validateSignup('Alex', 'a@example.com', 'password1', 'password2'), 'The passwords do not match.');
  assert.equal(validateLogin('', ''), 'Enter your email and password.');

  const user = await signup('Alex Rivera', 'Alex@example.com', 'password1', 'password1');
  assert.equal(user.name, 'Alex Rivera');
  assert.equal(user.email, 'alex@example.com');
  assert.equal(getAuthSnapshot().user?.id, user.id);
  const accounts = JSON.parse(values.get('commuteplus-accounts-v1')!);
  assert.equal(accounts.length, 1);
  assert.equal(accounts[0].password, undefined);
  assert.equal(accounts[0].passwordHash === 'password1', false);
  assert.ok(accounts[0].salt);
  assert.ok(accounts[0].passwordHash);
  await signup('Sam River', 'sam@example.com', 'anotherpass2', 'anotherpass2');
  const secondAccounts = JSON.parse(values.get('commuteplus-accounts-v1')!);
  assert.equal(secondAccounts.length, 2);
  assert.notEqual(secondAccounts[0].salt, secondAccounts[1].salt);
  await assert.rejects(signup('Alex Rivera', 'ALEX@example.com', 'password1', 'password1'), /already exists/);
  logout();
  assert.equal(getAuthSnapshot().user, null);
  await assert.rejects(login('alex@example.com', 'wrongpass2'), /incorrect/);
  await login('ALEX@example.com', 'password1');
  assert.equal(getAuthSnapshot().user?.id, user.id);
  assert.ok(values.has('commuteplus-session-v1'));
  const afterRefresh = await import('../src/data/auth.ts?after-refresh');
  assert.equal(afterRefresh.getAuthSnapshot().user?.id, user.id);
  values.set('commuteplus-demo-bookings-v1', '[]');
  afterRefresh.logout();
  assert.equal(values.has('commuteplus-session-v1'), false);
  assert.equal(JSON.parse(values.get('commuteplus-accounts-v1')!).length, 2);
  assert.equal(values.get('commuteplus-demo-bookings-v1'), '[]');
});
