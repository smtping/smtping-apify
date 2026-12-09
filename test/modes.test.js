import { test } from 'node:test';
import assert from 'node:assert/strict';
import { offlineCheck, catchallCheck, runOffline, runCatchall, summarize, isDomain, domainOf } from '../src/modes.js';

// Fake client with the SDK's request(method, path, body) signature.
const fakeClient = (respond) => {
  const calls = [];
  return {
    calls,
    async request(method, path, body) {
      calls.push({ method, path, body });
      return respond(method, path, body);
    },
  };
};

const OFFLINE = {
  email: 'a@x.com', domain: 'x.com', status: 'reject', reasons: ['spamtrap', 'role'],
  source: 'lists', verifiedAt: null, creditsCharged: 1, remainingCredits: 99,
};
const CATCHALL = (domain, result = 'catchall', creditsCharged = 1) => ({
  domain, check: 'catchall', result, matched: result === 'catchall', source: 'smtp-probe',
  checkedAt: '2026-12-09T10:00:00Z', creditsCharged, remainingCredits: 50,
});

test('offlineCheck trims and posts {email} to /verify/offline, response unchanged', async () => {
  const c = fakeClient(() => OFFLINE);
  const r = await offlineCheck(c, '  a@x.com ');
  assert.deepEqual(c.calls, [{ method: 'POST', path: '/verify/offline', body: { email: 'a@x.com' } }]);
  assert.deepEqual(r, OFFLINE);
  assert.equal(r.verifiedAt, null);
  assert.equal('band' in r, false);
});

test('catchallCheck sends {email} with @ and {domain} without', async () => {
  const c = fakeClient((m, p, b) => CATCHALL(b.domain || 'x.com'));
  await catchallCheck(c, ' a@x.com ');
  await catchallCheck(c, ' x.com ');
  assert.deepEqual(c.calls, [
    { method: 'POST', path: '/checks/catchall', body: { email: 'a@x.com' } },
    { method: 'POST', path: '/checks/catchall', body: { domain: 'x.com' } },
  ]);
});

test('empty input raises without any HTTP call', async () => {
  const c = fakeClient(() => ({}));
  await assert.rejects(offlineCheck(c, '   '), { name: 'ValidationError' });
  await assert.rejects(catchallCheck(c, ''), { name: 'ValidationError' });
  await assert.rejects(catchallCheck(c, null), { name: 'ValidationError' });
  assert.equal(c.calls.length, 0);
});

test('runCatchall checks each domain once and gives every row its domain answer', async () => {
  const c = fakeClient((m, p, b) => CATCHALL(b.domain, b.domain === 'y.com' ? 'not_catchall' : 'catchall'));
  const { rows, domains, answers } = await runCatchall(c, ['a@x.com', 'b@x.com', 'c@y.com', 'x.com'], { concurrency: 3 });
  assert.equal(domains, 2);
  assert.deepEqual(c.calls.map((k) => k.body), [{ domain: 'x.com' }, { domain: 'y.com' }]);
  assert.deepEqual(rows.map((r) => [r.email, r.domain, r.result]), [
    ['a@x.com', 'x.com', 'catchall'],
    ['b@x.com', 'x.com', 'catchall'],
    ['c@y.com', 'y.com', 'not_catchall'],
    [null, 'x.com', 'catchall'],
  ]);
  assert.deepEqual(rows[0], { email: 'a@x.com', ...CATCHALL('x.com') });
  assert.equal('band' in rows[0], false);
  // Credits come from the API calls, not the rows: 2 domains, not 4 rows.
  assert.equal(summarize('catchall', rows, { domains }, answers).creditsCharged, 2);
});

test('a non-fatal error becomes an error row, a fatal one stops the run', async () => {
  const boom = Object.assign(new Error('Service unavailable'), { name: 'SmtpingError' });
  const c = fakeClient((m, p, b) => { if (b.email === 'b@x.com') throw boom; return { ...OFFLINE, email: b.email }; });
  const rows = await runOffline(c, ['a@x.com', 'b@x.com'], { concurrency: 1 });
  assert.deepEqual(rows[1], { email: 'b@x.com', status: 'error', statusDescription: 'Service unavailable' });

  const noCredits = Object.assign(new Error('Not enough credits'), { name: 'InsufficientCreditsError' });
  const c2 = fakeClient(() => { throw noCredits; });
  await assert.rejects(
    runCatchall(c2, ['a@x.com'], { isFatal: (e) => e.name === 'InsufficientCreditsError' }),
    { name: 'InsufficientCreditsError' },
  );
});

test('summarize counts offline statuses and credits', () => {
  const rows = [OFFLINE, { ...OFFLINE, status: 'unknown', creditsCharged: 0 }, { ...OFFLINE, status: 'valid', source: 'history' }];
  assert.deepEqual(summarize('offline', rows), {
    mode: 'offline', total: 3, byStatus: { reject: 1, unknown: 1, valid: 1 }, creditsCharged: 2,
  });
});

test('isDomain and domainOf', () => {
  assert.equal(isDomain('example.com'), true);
  assert.equal(isDomain('sub.example.co.uk'), true);
  assert.equal(isDomain('a@example.com'), false);
  assert.equal(isDomain('localhost'), false);
  assert.equal(domainOf(' A@Example.com '), 'example.com');
  assert.equal(domainOf('Example.com'), 'example.com');
});
