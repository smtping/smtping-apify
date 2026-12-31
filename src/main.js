import { Actor, log } from 'apify';
import Smtping, { isEmail, AuthenticationError, InsufficientCreditsError } from '@smtping/sdk';
import { MODES, isDomain, runOffline, runCatchall, summarize } from './modes.js';
import { progressMessage } from './progress.js';
import { addressOf, decodeText, extractEmails } from './emails.js';
import { classify, catchAllResolvedCounts } from './verdicts.js';

await Actor.init();

const input = (await Actor.getInput()) || {};
const {
  apiKey,
  mode = 'verify',
  emails = [],
  fileUrl,
  outputFilter = 'all',
  bulkThreshold = 50,
  concurrency = 5,
} = input;

if (!apiKey) await Actor.fail('Missing SMTPing API key. Get one at https://smtping.com/pricing');
if (!MODES.includes(mode)) await Actor.fail(`Unknown mode "${mode}". Use one of: ${MODES.join(', ')}`);

let raw = emails.map(addressOf);

if (fileUrl) {
  log.info('Downloading list', { fileUrl });
  const res = await fetch(fileUrl);
  if (!res.ok) await Actor.fail(`Could not download list: HTTP ${res.status}`);
  raw = raw.concat(extractEmails(decodeText(new Uint8Array(await res.arrayBuffer()))));
}

// In catchall mode a line may also be a bare domain.
const accepted = mode === 'catchall' ? (v) => isEmail(v) || isDomain(v) : isEmail;
const list = [...new Set(raw.map((e) => String(e || '').trim().toLowerCase()).filter(accepted))];
if (!list.length) await Actor.fail(mode === 'catchall' ? 'No valid email address or domain found in the input.' : 'No valid email address found in the input.');
log.info(`${list.length} unique ${mode === 'catchall' ? 'addresses or domains' : 'addresses'} to check (mode: ${mode})`);

const client = new Smtping({ apiKey, userAgent: 'smtping-apify/1.3.1' });

if (mode !== 'verify') {
  // Offline and catch-all: one row per input line with the API fields unchanged (no band, no action).
  // Bulk threshold and the row filter apply to verify mode only.
  const isFatal = (err) => err instanceof AuthenticationError || err instanceof InsufficientCreditsError;
  let rows, summary;
  try {
    if (mode === 'offline') {
      rows = await runOffline(client, list, { concurrency, isFatal });
      summary = summarize('offline', rows);
    } else {
      const out = await runCatchall(client, list, { concurrency, isFatal });
      rows = out.rows;
      summary = summarize('catchall', rows, { domains: out.domains }, out.answers);
    }
  } catch (err) {
    if (err instanceof AuthenticationError) await Actor.fail('Invalid SMTPing API key.');
    if (err instanceof InsufficientCreditsError) await Actor.fail('Not enough SMTPing credits. Top up at https://smtping.com/pricing');
    throw err;
  }
  await Actor.pushData(rows);
  await Actor.setValue('SUMMARY', summary);
  await Actor.setStatusMessage(`Done: ${summary.total} rows, ${summary.creditsCharged} credits charged`, { isStatusMessageTerminal: true });
  log.info('Summary', summary);
  await Actor.exit();
}

const keep = {
  all: () => true,
  safe_judgement: (r) => r.band === 'safe' || r.band === 'judgement',
  safe: (r) => r.band === 'safe',
}[outputFilter] || (() => true);

let results;
try {
  if (list.length >= bulkThreshold) {
    const job = await client.bulk.create(list);
    log.info('Bulk job created', { jobId: job.jobId });
    await Actor.setStatusMessage(`Bulk job ${job.jobId} submitted, ${list.length.toLocaleString('en-US')} addresses`);
    let lastMessage = '';
    results = await client.bulk.wait(job.jobId, {
      timeout: 355 * 60000,
      onProgress: (s) => {
        // "400 of 1,000 verified, 600 left" from the API counts; falls back to the list size, then to the percentage.
        const message = progressMessage(s, list.length);
        if (message === lastMessage) return;
        lastMessage = message;
        log.info(message);
        Promise.resolve(Actor.setStatusMessage(message)).catch(() => {});
      },
    });
  } else {
    results = await client.verifyMany(list, { concurrency });
  }
} catch (err) {
  if (err instanceof AuthenticationError) await Actor.fail('Invalid SMTPing API key.');
  if (err instanceof InsufficientCreditsError) await Actor.fail('Not enough SMTPing credits. Top up at https://smtping.com/pricing');
  throw err;
}

results = results.map(classify);
const summary = { total: results.length, safe: 0, judgement: 0, do_not_send: 0, error: 0, byStatus: {} };
for (const r of results) {
  summary[r.band] = (summary[r.band] || 0) + 1;
  summary.byStatus[r.status] = (summary.byStatus[r.status] || 0) + 1;
}
Object.assign(summary, catchAllResolvedCounts(results));

const kept = results.filter(keep);
await Actor.pushData(kept);
await Actor.setValue('SUMMARY', summary);
if (typeof Actor.setStatusMessage === 'function') {
  await Actor.setStatusMessage(`Done: ${summary.safe} safe, ${summary.judgement} judgement, ${summary.do_not_send} do not send`, { isStatusMessageTerminal: true });
}
log.info('Summary', summary);

await Actor.exit();
