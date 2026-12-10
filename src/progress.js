// Status message for a bulk job, built from GET /verify/bulk/{jobId}. No Apify or SDK import, so it can be tested alone.

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const fmt = (n) => n.toLocaleString('en-US');

// st: the job status from the API. fallbackTotal: addresses sent, used when the API has no totalEmails (older jobs).
export function progressMessage(st = {}, fallbackTotal = null) {
  const status = String(st.status || '');
  if (status === 'Paused') return 'Paused';
  // Preparing: waiting to start (Queued and Ready are the names of before 10/12/2026).
  if (status === 'Preparing' || status === 'Queued' || status === 'Ready') {
    const pos = num(st.queuePosition);
    return pos != null ? `Preparing, position ${fmt(pos)}` : 'Preparing, starting soon';
  }
  const processed = num(st.processedEmails);
  const total = num(st.totalEmails) ?? num(fallbackTotal);
  if (processed != null && total != null && total > 0) {
    const remaining = num(st.remainingEmails) ?? Math.max(total - processed, 0);
    return `${fmt(Math.min(processed, total))} of ${fmt(total)} verified, ${fmt(remaining)} left`;
  }
  const pct = num(st.progress);
  if (pct != null) return `Verifying: ${pct}%`;
  return 'Verifying';
}
