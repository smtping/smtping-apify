import test from 'node:test';
import assert from 'node:assert/strict';
import { classify } from '../src/verdicts.js';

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
