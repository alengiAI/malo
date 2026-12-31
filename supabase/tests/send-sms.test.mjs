// Runs the real login-code function with a pretend Mithenga, so no SMS is ever sent.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { Webhook } from 'standardwebhooks';

const key = Buffer.from('a-secret-only-for-this-test').toString('base64');
const secret = `v1,whsec_${key}`;
let env;
let handler;
let sent;
let answer;
const logged = [];

console.error = (...parts) => logged.push(parts.join(' '));
globalThis.fetch = async (url, options) => {
  sent.push({ url, headers: options.headers, body: JSON.parse(options.body) });
  return answer();
};
globalThis.Deno = { env: { get: (name) => env[name] }, serve: (fn) => (handler = fn) };
await import('../functions/send-sms/index.ts');

beforeEach(() => {
  env = { MITHENGA_API_KEY: 'test-key', SEND_SMS_HOOK_SECRET: secret, MITHENGA_SENDER_ID: 'Malo' };
  sent = [];
  logged.length = 0;
  answer = () =>
    Response.json({ id: 55, status: 'queued', accepted: 1, rejected: [] }, { status: 202 });
});

function call({ phone = '265991234567', signedWith = key, at = new Date() } = {}) {
  const body = JSON.stringify({ user: { phone }, sms: { otp: '561166' } });
  const headers = {
    'webhook-id': 'msg_1',
    'webhook-timestamp': String(Math.floor(at.getTime() / 1000)),
    'webhook-signature': new Webhook(signedWith).sign('msg_1', at, body),
  };
  return handler(new Request('https://malo.test/send-sms', { method: 'POST', headers, body }));
}

test('sends the code through Mithenga', async () => {
  assert.equal((await call()).status, 200);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].url, 'https://mithenga.com/api/v1/sms/messages');
  assert.equal(sent[0].headers['X-API-Key'], 'test-key');
  assert.equal(sent[0].headers['Idempotency-Key'], 'msg_1');
  assert.equal(sent[0].body.sender_id, 'Malo');
  assert.deepEqual(sent[0].body.to, ['265991234567']);
  assert.match(sent[0].body.text, /561166/);
  assert.ok(sent[0].body.text.length <= 160, 'fits in one SMS');
});

test('uses the shared test sender until Malo has its own', async () => {
  delete env.MITHENGA_SENDER_ID;
  await call();
  assert.equal(sent[0].body.sender_id, 'Mithenga');
});

test('refuses calls that Supabase did not sign, or that are old', async () => {
  const wrong = Buffer.from('another-secret').toString('base64');
  assert.equal((await call({ signedWith: wrong })).status, 401);
  assert.equal((await call({ at: new Date(Date.now() - 3600_000) })).status, 401);
  assert.equal(sent.length, 0);
});

test('accepts either secret while one is being replaced', async () => {
  env.SEND_SMS_HOOK_SECRET = `v1,whsec_${Buffer.from('new-one').toString('base64')}|${secret}`;
  assert.equal((await call()).status, 200);
});

test('accepts a secret pasted with quotes or spaces', async () => {
  env.SEND_SMS_HOOK_SECRET = ` "${secret}"\n`;
  assert.equal((await call()).status, 200);
});

test('explains a wrong secret without showing it', async () => {
  env.SEND_SMS_HOOK_SECRET = 'mk_live_somethingelse';
  assert.equal((await call()).status, 401);
  assert.match(logged.join(), /Signature check failed.*unexpected/);
  assert.doesNotMatch(logged.join(), /somethingelse/);
});

test('does not pay for numbers outside Malawi', async () => {
  assert.equal((await call({ phone: '447700900123' })).status, 422);
  assert.equal(sent.length, 0);
});

test('reports a refusal, and keeps the number and the code out of the logs', async () => {
  answer = () =>
    Response.json(
      { accepted: 0, rejected: [{ number: '265991234567', code: 'NOT_TEST_NUMBER' }] },
      { status: 202 },
    );
  const response = await call();
  assert.equal(response.status, 502);
  assert.equal((await response.json()).error.http_code, 502);
  assert.match(logged.join(), /NOT_TEST_NUMBER/);
  assert.doesNotMatch(logged.join(), /991234567|561166/);
});

test('reports no credit and a lost connection', async () => {
  answer = () => Response.json({ code: 'INSUFFICIENT_CREDIT' }, { status: 402 });
  assert.equal((await call()).status, 502);
  answer = () => Promise.reject(new TypeError('offline'));
  assert.equal((await call()).status, 502);
});

test('sends nothing before the secrets are set', async () => {
  delete env.MITHENGA_API_KEY;
  assert.equal((await call()).status, 500);
  assert.equal(sent.length, 0);
});
