import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apply, query } from './index.js';

const endpoint = 'https://api.deepseek.com/user/balance';
const grant = { kind: 'api-key', endpoint, headers: { authorization: 'Bearer fixture' } };
const auth = { authorize: async () => grant };
const row = { total_balance: '48.20', topped_up_balance: '40.00', granted_balance: '8.20', currency: 'CNY' };

test('only uses the official API route and returns display fields', async () => {
  const result = await query({ authorize: async request => {
    assert.equal(request.destination.url, endpoint);
    assert.deepEqual(request.accepts, ['api-key']);
    return grant;
  } }, async (url, init) => {
    assert.equal(url, endpoint);
    assert.equal(init.redirect, 'error');
    assert.equal(init.headers.authorization, grant.headers.authorization);
    return Response.json({ is_available: true, balance_infos: [{ ...row, private: 'hidden' }] });
  });
  assert.deepEqual(result, { available: true, total: '48.20', topped: '40.00', granted: '8.20', currency: 'CNY' });
});

test('missing, account and custom deployment grants never send a request', async () => {
  for (const value of [undefined, { ...grant, kind: 'account' }, { ...grant, endpoint: 'https://example.org' }]) {
    const result = await query({ authorize: async () => value }, () => assert.fail());
    assert.deepEqual(result, { error: 'configure' });
  }
});

test('never relays upstream errors or malformed balances', async () => {
  for (const [status, error] of [[401, 'configure'], [403, 'configure'], [429, 'limit'], [500, 'network']]) {
    assert.deepEqual(await query(auth, async () => new Response('secret', { status })), { error });
  }
  const result = await query(auth, async () => Response.json({
    is_available: true, balance_infos: [{ ...row, total_balance: 'secret' }],
  }));
  assert.deepEqual(result, { error: 'format' });
  assert.deepEqual(await query(auth, async () => Response.json({ is_available: false })), { error: 'unavailable' });
});

test('owner route coalesces concurrent refreshes and does not cache responses', async () => {
  let route, calls = 0;
  apply({
    connection: { fetch: { register(value) { route = value; } } },
    effect: register => register(),
    deepseekAuth: { authorize: async () => { calls++; } },
  });
  assert.deepEqual(route.methods, ['POST']);
  const results = await Promise.all([route.fetch(), route.fetch()]);
  assert.equal(calls, 1);
  assert.equal(results[0].headers.get('cache-control'), 'no-store');
  await route.fetch();
  assert.equal(calls, 2);
});
