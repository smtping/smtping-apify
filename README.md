# SMTPing Email Verifier: catch-all domains and security gateways resolved, 14 verdicts, from $0.15 per 1,000

**Get a clear answer where most email verifiers stop.** Two kinds of addresses usually come back as "catch-all", "accept-all" or "unknown":

1. **Catch-all domains**, which accept every address, real or not.
2. **Companies protected by a secure email gateway (SEG)** such as Proofpoint, Mimecast, Barracuda, Cisco Secure Email, Trend Micro or Symantec, which hide the real mailbox behind a filter.

These are often the best B2B contacts on a list. SMTPing keeps working on them and gives many of them a final **valid** or **invalid**. What cannot be proven is labelled honestly, never sold to you as valid.

It also finds what a valid/invalid check never shows: **spamtraps, complainers, spambots, blacklisted domains and disposable addresses**.

### Measured on a hard list

2,756 B2B addresses that an earlier check had left as catch-all or unknown (December 2026):

| Result | Addresses |
| --- | --- |
| **Resolved: valid, invalid or risky** | **2,038 (74%)** |
| of which valid | 317 |
| of which invalid | 1,565 |
| of which risky, with a recommended action | 156 |
| Kept as catch-all, not proven | 685 (25%) |
| Unknown, not charged | **33 (1%)** |

- **Catch-all domains: 1,135 addresses got a final verdict**, 213 valid and 922 invalid. That is 62% of the catch-all addresses of this list.
- **Security gateways: 698 of 1,153 addresses resolved (61%)**, 202 valid, 485 invalid and 11 risky, behind Proofpoint, Mimecast, Barracuda, Cisco, Trend Micro and similar filters.

## What you get that a basic verifier does not give

| On your list | Basic SMTP check | SMTPing |
| --- | --- | --- |
| Catch-all domain | "catch-all", you decide alone | Valid or invalid for many of them, with `catchAllResolved: true` on the row |
| Company behind Proofpoint, Mimecast, Barracuda, Cisco... | "unknown" or a false "valid" | Checked further, with a clear verdict when there is proof |
| Mail server that refuses or blocks the check | "unknown", often charged | `risky`, with a recommended action |
| DNS that did not answer this time | "unknown" | `unknown`, **free** |
| Spamtrap that accepts mail | "valid" | `spamtrap`, do not send |
| Person who reports mail as spam | "valid" | `complainer`, do not send |
| Bot that opens and clicks everything | "valid" | `spambot`, do not send |
| Old consumer domain (aol.fr, wanadoo.fr...) | "valid" or "unknown" | `risky_legacy`, engaged contacts only |
| noreply@, donotreply@ | "valid" | `no_reply`, do not send |
| gmial.com, hotmial.com | "invalid" | `typo`, so you can correct it |

## Who uses it

- **Cold email and sales teams**: clean leads scraped from Google Maps, LinkedIn or company sites before the first send, including the catch-all companies you would otherwise throw away.
- **Agencies**: one run per client list, with a verdict and an action on every row.
- **Newsletters and e-commerce**: remove spamtraps, complainers and full inboxes before a campaign.
- **Developers and data teams**: add a verification step after any Apify scraper, through the API, a webhook, Make, Zapier or n8n.

## Why SMTPing

- **Catch-all resolved.** Each row says whether the domain is catch-all (`catchAllDomain`) and whether the address still got a clear verdict (`catchAllResolved`). The run summary counts them.
- **Security gateways handled.** An acceptance by a filter is not a proof that the mailbox exists, so it is never reported as valid on that basis alone.
- **Large risk databases.** 150M known spamtraps, 70M complainers, 2M+ spambots and bot clickers, 3,500+ disposable domains monitored daily.
- **Fair billing.** From **$0.15 per 1,000** on the 1M pack, $0.38 per 1,000 on 100k. Pay-as-you-go credits never expire. `unknown`, duplicates and rejected requests are free.
- **25 free credits every day** on every account, no card required.
- **A decision, not only a status.** 14 verdicts in 3 groups (safe, judgement, do_not_send), each with a recommended action, plus free-provider, role-account and typo flags.
- **No email is sent.** Nobody on your list receives anything.

The Actor itself is free. Verifications use the credits of your SMTPing account.

## How to use

1. Create a free account at [smtping.com](https://smtping.com) and copy your key from Dashboard > API.
2. Paste the key, then paste your addresses or a public CSV/TXT URL.
3. Choose which rows to keep and click **Start**.

From 50 addresses, the Actor submits one bulk job (up to 100,000 per run) and shows live progress in the run status, for example "400 of 1,000 verified, 600 left", or the queue position while the job waits to start.

## Modes

The `mode` input picks what the Actor does. The default is `verify`, the full verification described below; nothing changes for existing runs.

| Mode | What it does | Credits |
| --- | --- | --- |
| `verify` (default) | Full verification, one of 14 verdicts per address | 1 per address, free when unknown |
| `offline` | No SMTP connection: checks the address against our lists (syntax, MX, spamtrap, complainer, blacklist, spambot, disposable, typo, role) and earlier verifications | 1 for a reject or an earlier verdict, free when unknown |
| `catchall` | Tells whether the domain accepts every address. Each domain is checked once and every row of that domain gets its answer. Lines may be addresses or bare domains | 1 per domain, free when cached or unknown |

In `offline` and `catchall` modes each dataset row carries the API fields unchanged (no `band` or `action`), and **Rows to keep** and **Bulk threshold** do not apply. Use the `offline` or `catchall` dataset view in the Output tab.

Offline row:

```json
{
  "email": "info@example.com",
  "domain": "example.com",
  "status": "reject",
  "reasons": ["role"],
  "source": "lists",
  "verifiedAt": null,
  "creditsCharged": 1,
  "remainingCredits": 4210
}
```

`status` is `reject`, the verdict of an earlier full verification (`source` is `history`, with `verifiedAt`), or `unknown`.

Catch-all row (the input address is added as `email`, null for a bare domain):

```json
{
  "email": "john@example.com",
  "domain": "example.com",
  "check": "catchall",
  "result": "catchall",
  "matched": true,
  "source": "smtp-probe",
  "checkedAt": "2026-12-09T10:00:00Z",
  "creditsCharged": 1,
  "remainingCredits": 4209
}
```

`result` is `catchall`, `not_catchall` or `unknown`; `source` is `smtp-probe` or `cache`.

## Verdicts and groups

### safe: send

| Verdict | Meaning |
| --- | --- |
| `valid` | Mailbox exists and accepts mail |
| `alias` | Privacy alias forwarding to a real mailbox |

### judgement: decide per campaign

| Verdict | Meaning | Recommended action |
| --- | --- | --- |
| `catchall` | The domain accepts every address and this one could not be confirmed | Send carefully, in small batches |
| `risky` | We tried to check this mailbox, but its mail server could not be reached, refused our check, or accepted the address without any proof. It may exist or not. | Send only to people who opened or clicked recently, in small batches. Charged like every verdict. Only unknown is free. |
| `unknown` | We could not check this address this time, for example because its DNS did not answer | Check it again later; not charged |
| `risky_legacy` | Old email domain few people still use (aol.fr, wanadoo.fr...); the mailbox could not be confirmed and most are dead | Send to recently engaged contacts only; charged |

### do_not_send: remove

| Verdict | Meaning |
| --- | --- |
| `invalid` | Mailbox or domain cannot receive mail; will bounce |
| `spamtrap` | Exists only to catch senders; the most damaging address on a list |
| `disposable` | Temporary, throwaway address |
| `blacklisted` | Domain appears on blocklists |
| `complainer` | History of marking mail as spam |
| `spambot` | Automated clicker that inflates engagement metrics |
| `inbox_full` | Mailbox over quota; mail bounces |
| `no_reply` | No-reply address (noreply@, donotreply@...): nobody reads it |
| `typo` | Misspelled domain (gmial.com); correct it or remove |

### Catch-all resolved

A catch-all domain accepts every address, so most checkers stop there. SMTPing still gives many of these addresses a clear answer, valid or invalid: we call them catch-all resolved. The ones that stay Catch-all could not be confirmed.

- `catchAllDomain`: `yes`, `no` or `unknown`. Whether the domain accepts every address.
- `catchAllResolved`: true when the domain is catch-all and the address still got a clear verdict, valid or invalid.

Both are missing or null when the API does not know them.

Real example of the risk lists, on a 27,850-address B2B list: 150 spamtraps (0.5%), 76 complainers and 24 spambots, none of which a basic valid/invalid check would remove.

## Output

In `verify` mode, one dataset row per address:

```json
{
  "email": "john@example.com",
  "status": "valid",
  "band": "safe",
  "action": "Send",
  "statusDescription": "safe to send",
  "catchAllDomain": "no",
  "catchAllResolved": false,
  "isFreeDomain": false,
  "isRoleBasedDomain": false,
  "isTypos": false,
  "domain": "example.com"
}
```

The `SUMMARY` record in the key-value store gives counts per group and per verdict, plus `catchAllResolvedValid` and `catchAllResolvedInvalid` when known (already included in the valid and invalid counts: do not add them). Export as CSV, JSON or Excel from the Output tab, or connect Make, Zapier or n8n.

## Input

| Field | Description |
| --- | --- |
| SMTPing API key | Required, stored as a secret |
| Mode | `verify` (default), `offline` or `catchall` |
| Email addresses | One per line; duplicates removed. In `catchall` mode a line may be a bare domain |
| List URL | Public CSV or TXT; every address found is verified |
| Rows to keep | `all`, `safe_judgement` or `safe` (verify mode) |
| Bulk threshold | Size from which one bulk job is used (default 50, verify mode) |
| Concurrency | Parallel single calls (default 5) |

## Use it after another Actor

1. Run your scraper (Google Maps, LinkedIn, company websites...).
2. Export the emails, or give this Actor a public CSV or TXT link in **List URL**: it picks up every address it finds in the file.
3. Set **Rows to keep** to `safe` for a list ready to send, or `safe_judgement` to review catch-all and risky addresses yourself.

## FAQ

### What is a catch-all resolved?
An address on a domain that accepts everything, for which SMTPing still reached a clear verdict. `status` is then `valid` or `invalid` and `catchAllResolved` is true.

### Are all catch-all addresses resolved?
No. When nothing proves that the mailbox exists or not, the row stays `catchall`. We prefer an honest catch-all to a false valid.

### What is the difference between risky and unknown?
`risky`: we really tried and the mail server gave no usable answer (1 credit). `unknown`: we could not check this time, for example because the DNS did not answer (free, check again later).

### Can I verify a domain without an address?
Yes, with `mode: catchall`: one line per domain, 1 credit per domain, free when cached or unknown.

### How many addresses can I verify in one run?
Up to 100,000. From 50 addresses the Actor uses one bulk job and shows live progress.

### Do I need an API key?
Yes, a free one: create an account at [smtping.com](https://smtping.com), then copy the key from Dashboard > API. It is stored as a secret input.

## Links

- Pricing: https://smtping.com/pricing
- API docs and full verdict reference: https://smtping.com/docs
- Node, Python and PHP SDKs, MCP server: https://smtping.com/docs
- Support: support@smtping.com
- Blog: [SMTPedia](https://smtpedia.com)
