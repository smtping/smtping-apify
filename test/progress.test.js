import { test } from 'node:test';
import assert from 'node:assert/strict';
import { progressMessage } from '../src/progress.js';

test('processed, total and remaining from the API', () => {
  const st = { status: 'Processing', progress: 40, processedEmails: 400, totalEmails: 1000, remainingEmails: 600 };
  assert.equal(progressMessage(st, 1000), '400 of 1,000 verified, 600 left');
});

test('remaining computed when the API has none', () => {
  assert.equal(progressMessage({ status: 'Processing', processedEmails: 250, totalEmails: 1000, remainingEmails: null }), '250 of 1,000 verified, 750 left');
});

test('older job without totalEmails falls back to the number of addresses sent', () => {
  const st = { status: 'Processing', progress: 12, processedEmails: 1200, totalEmails: null, remainingEmails: null };
  assert.equal(progressMessage(st, 10000), '1,200 of 10,000 verified, 8,800 left');
});

test('no counts at all falls back to the percentage, then to a plain message', () => {
  assert.equal(progressMessage({ status: 'Processing', progress: 40, processedEmails: null, totalEmails: null }), 'Verifying: 40%');
  assert.equal(progressMessage({ status: 'Processing' }), 'Verifying');
  assert.equal(progressMessage(undefined), 'Verifying');
});

test('queued jobs show the queue position when there is one', () => {
  assert.equal(progressMessage({ status: 'Preparing', queuePosition: 3, processedEmails: 0, totalEmails: 1000 }, 1000), 'Preparing, position 3');
  assert.equal(progressMessage({ status: 'Preparing', queuePosition: null }, 1000), 'Preparing, starting soon');
  assert.equal(progressMessage({ status: 'Queued', queuePosition: 2 }, 1000), 'Preparing, position 2'); // older API
  assert.equal(progressMessage({ status: 'Paused' }, 1000), 'Paused');
});

test('succeeded job reads all verified, nothing left', () => {
  assert.equal(progressMessage({ status: 'Succeeded', processedEmails: 1000, totalEmails: 1000, remainingEmails: 0 }), '1,000 of 1,000 verified, 0 left');
});
