// Offline and catch-all modes. No Apify or SDK import here, so the helpers can be tested with a fake client.

export const MODES = ['verify', 'offline', 'catchall'];

const DOMAIN_RE = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i;
export const isDomain = (v) => DOMAIN_RE.test(String(v || '').trim());

const validationError = (message) => Object.assign(new Error(message), { name: 'ValidationError', status: 0 });

// POST /verify/offline {email}. 1 credit for a reject or an earlier verdict, free when unknown.
export async function offlineCheck(client, email) {
  const e = String(email || '').trim();
  if (!e) throw validationError('Email is required');
  return client.request('POST', '/verify/offline', { email: e });
}

// POST /checks/catchall with {email} when the value contains "@", otherwise {domain}.
// 1 credit for a new answer, free when cached or unknown.
export async function catchallCheck(client, value) {
  const v = String(value || '').trim();
  if (!v) throw validationError('Domain or email is required');
  return client.request('POST', '/checks/catchall', v.includes('@') ? { email: v } : { domain: v });
}

export const domainOf = (value) => {
  const v = String(value || '').trim().toLowerCase();
  return v.includes('@') ? v.slice(v.lastIndexOf('@') + 1) : v;
};

// Runs fn over items with a fixed number of workers, keeps the order.
// A fatal error (bad key, no credits) stops the run; any other error becomes onError(item, err).
async function pool(items, concurrency, fn, onError, isFatal) {
  const out = new Array(items.length);
  let i = 0;
  let fatal = null;
  const worker = async () => {
    while (i < items.length && !fatal) {
      const idx = i++;
      try { out[idx] = await fn(items[idx]); }
      catch (err) {
        if (isFatal(err)) { fatal = fatal || err; return; }
        out[idx] = onError(items[idx], err);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(concurrency, items.length)) }, worker));
  if (fatal) throw fatal;
  return out;
}

// One row per address: the API response unchanged.
export async function runOffline(client, emails, { concurrency = 5, isFatal = () => false } = {}) {
  return pool(
    emails,
    concurrency,
    (email) => offlineCheck(client, email),
    (email, err) => ({ email, status: 'error', statusDescription: err.message }),
    isFatal,
  );
}

// Each domain is checked once; every input row gets its domain's answer, with its own address in `email`
// (null when the input row is a bare domain).
export async function runCatchall(client, inputs, { concurrency = 5, isFatal = () => false } = {}) {
  const domains = [...new Set(inputs.map(domainOf).filter(Boolean))];
  const answers = await pool(
    domains,
    concurrency,
    (domain) => catchallCheck(client, domain),
    (domain, err) => ({ domain, check: 'catchall', result: 'error', statusDescription: err.message }),
    isFatal,
  );
  const byDomain = new Map(domains.map((d, k) => [d, answers[k]]));
  const rows = inputs.map((input) => ({ email: input.includes('@') ? input : null, ...byDomain.get(domainOf(input)) }));
  return { rows, domains: domains.length, answers };
}

// Counts for the SUMMARY record of the new modes (no band, the API fields stay as they are).
// creditRows: one entry per API call (for catchall, one per domain, so shared answers are not counted twice).
export function summarize(mode, rows, extra = {}, creditRows = rows) {
  const key = mode === 'catchall' ? 'result' : 'status';
  const counts = {};
  for (const r of rows) counts[r[key]] = (counts[r[key]] || 0) + 1;
  const credits = creditRows.reduce((n, r) => n + (Number(r.creditsCharged) || 0), 0);
  return { mode, total: rows.length, ...extra, [mode === 'catchall' ? 'byResult' : 'byStatus']: counts, creditsCharged: credits };
}
