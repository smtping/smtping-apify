// No Apify or SDK import here, so the verdict map can be tested alone.

// Verdict map, aligned with https://smtping.com/docs#result
const VERDICTS = {
  valid:          ['safe', 'Send'],
  alias:          ['safe', 'Send, privacy alias forwarding to a real mailbox'],
  catchall:       ['judgement', 'Send carefully, in small batches'],
  risky:          ['judgement', 'Send only to people who opened or clicked recently, in small batches'],
  unknown:        ['judgement', 'Could not be checked this time, check it again later (not charged)'],
  risky_legacy:   ['judgement', 'Old email domain, mailbox not confirmed and probably dead: engaged contacts only'],
  invalid:        ['do_not_send', 'Remove, will bounce'],
  spamtrap:       ['do_not_send', 'Remove immediately, spamtrap'],
  disposable:     ['do_not_send', 'Remove, throwaway address'],
  blacklisted:    ['do_not_send', 'Remove, domain on blocklists'],
  complainer:     ['do_not_send', 'Remove, history of spam complaints'],
  spambot:        ['do_not_send', 'Remove, automated clicker'],
  inbox_full:     ['do_not_send', 'Remove, mailbox over quota, will bounce'],
  no_reply:       ['do_not_send', 'Remove, no-reply address that never reads mail'],
  typo:           ['do_not_send', 'Remove or correct, misspelled domain'],
  // Retired: the API no longer returns it. Kept so an older result stays in the safe group.
  valid_catchall: ['safe', 'Send'],
};
const SERVER_BANDS = { safe: 'safe', judgement: 'judgement', avoid: 'do_not_send' };
export const classify = (r) => {
  const s = String(r.status || '').toLowerCase().replace(/-/g, '_');
  const key = s === 'catch_all' ? 'catchall' : s;
  // A verdict added to the API later is never dropped: judgement, review manually.
  const [band, action] = VERDICTS[key] || (s === 'error' ? ['error', 'Request failed, retry'] : ['judgement', 'Review manually']);
  // The API decides the band (it may move an address, e.g. a mistyped domain); the map above is the fallback and gives the action.
  const server = SERVER_BANDS[r.band];
  if (!server || server === band) return { ...r, band, action };
  return { ...r, band: server, action: r.didYouMean ? `Check the domain, did you mean ${r.didYouMean}` : 'Review manually' };
};

// Catch-all resolved counts for the SUMMARY record, or {} when no row says it (not known is never 0).
// They are included in the valid and invalid counts, never added to a total.
export function catchAllResolvedCounts(rows) {
  if (!rows.some((r) => typeof r.catchAllResolved === 'boolean')) return {};
  const count = (status) => rows.filter((r) => r.catchAllResolved === true && r.status === status).length;
  return { catchAllResolvedValid: count('valid'), catchAllResolvedInvalid: count('invalid') };
}
