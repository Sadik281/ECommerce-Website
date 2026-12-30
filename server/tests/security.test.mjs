import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 5010;
const base = `http://127.0.0.1:${port}/api`;

async function waitForHealth() {
  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      const response = await fetch(`${base}/health`);
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('Server did not become healthy');
}

test('security server integration', async (t) => {
  const child = spawn(process.execPath, ['index.js'], {
    cwd: serverDir,
    env: { ...process.env, PORT: String(port), CORS_ORIGINS: 'http://localhost:8000', NODE_ENV: 'test' },
    stdio: 'ignore',
  });
  t.after(() => child.kill('SIGTERM'));
  await waitForHealth();

  const health = await fetch(`${base}/health`);
  assert.equal(health.status, 200);

  const admin = await fetch(`${base}/admin/users`);
  assert.equal(admin.status, 401);

  const allowed = await fetch(`${base}/health`, { headers: { Origin: 'http://localhost:8000' } });
  assert.equal(allowed.headers.get('access-control-allow-origin'), 'http://localhost:8000');

  const bad = await fetch(`${base}/health`, { headers: { Origin: 'http://evil.example' } });
  assert.equal(bad.headers.get('access-control-allow-origin'), null);

  const loginStatuses = [];
  for (let i = 0; i < 12; i++) {
    const response = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'testcustomer1798564475896@jontro.bd', password: 'wrong' }),
    });
    loginStatuses.push(response.status);
  }
  assert.ok(loginStatuses.includes(429));
});
