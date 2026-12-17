import test from 'node:test';
import assert from 'node:assert/strict';
import { classify, catchAllResolvedCounts } from '../src/verdicts.js';

test('risky is in the judgement group, like catchall and risky_legacy', () => {
  for (const status of ['risky', 'catchall', 'catch_all', 'risky_legacy', 'unknown']) {
    assert.equal(classify({ status }).band, 'judgement', status);
    assert.equal(classify({ status, band: 'judgement' }).band, 'judgement', status);
    assert.notEqual(classify({ status }).action, 'Review manually', status);
  }
  assert.equal(
    classify({ email: 'john@example.com', status: 'risky', band: 'judgement' }).action,
    'Send only to people who opened or clicked recently, in small batches',
  );
});

test('only the action of unknown says not charged', () => {
  assert.match(classify({ status: 'unknown' }).action, /not charged/);
  assert.doesNotMatch(classify({ status: 'risky' }).action, /not charged/);
});

test('the group decided by the API wins', () => {
  assert.equal(classify({ status: 'valid', band: 'avoid' }).band, 'do_not_send');
  assert.equal(classify({ status: 'risky', band: 'avoid' }).band, 'do_not_send');
});

test('a verdict this version does not know is kept for review', () => {
  assert.deepEqual(classify({ status: 'brand_new' }), { status: 'brand_new', band: 'judgement', action: 'Review manually' });
  assert.equal(classify({ status: 'brand_new', band: 'safe' }).band, 'safe');
  assert.equal(classify({ status: 'error' }).band, 'error');
});

test('the retired valid_catchall is still read, in the safe group', () => {
  assert.equal(classify({ status: 'valid_catchall' }).band, 'safe');
  assert.equal(classify({ status: 'valid_catchall', band: 'safe' }).action, 'Send');
});

test('the catch-all facts pass through, and stay absent or null when not known', () => {
  const row = classify({ status: 'valid', band: 'safe', catchAllDomain: 'yes', catchAllResolved: true });
  assert.equal(row.catchAllDomain, 'yes');
  assert.equal(row.catchAllResolved, true);
  assert.equal('catchAllResolved' in classify({ status: 'valid' }), false);
  assert.equal(classify({ status: 'valid', catchAllResolved: null }).catchAllResolved, null);
});

test('catch-all resolved counts, left out when no row says it', () => {
  assert.deepEqual(catchAllResolvedCounts([{ status: 'valid' }, { status: 'invalid', catchAllResolved: null }]), {});
  assert.deepEqual(catchAllResolvedCounts([{ status: 'valid', catchAllResolved: false }]), { catchAllResolvedValid: 0, catchAllResolvedInvalid: 0 });
  assert.deepEqual(catchAllResolvedCounts([
    { status: 'valid', catchAllResolved: true },
    { status: 'invalid', catchAllResolved: true },
    { status: 'invalid', catchAllResolved: true },
    { status: 'catchall', catchAllResolved: false },
  ]), { catchAllResolvedValid: 1, catchAllResolvedInvalid: 2 });
});
