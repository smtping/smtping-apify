# SMTPing Email Verifier: 14 verdicts, from $0.15 per 1,000

Verify and clean email lists before you send. Most verifiers stop at valid, invalid and catch-all. SMTPing also flags **spamtraps, complainers, spambots, blacklisted domains and disposables**, the addresses that pass a basic SMTP check and still damage your sender reputation.

The Actor is free. Verifications use credits on your SMTPing account.

## Why SMTPing

- **Price.** From **$0.15 per 1,000** on the 1M pack, $0.38 per 1,000 on 100k. Credits never expire on pay-as-you-go.
- **Unknown is free.** When we could not check an address this time, for example because its DNS did not answer, the result is `unknown` and you are not charged. Every other verdict costs 1 credit. Duplicates and rejected requests are free too.
- **Largest risk databases.** 150M known spamtraps, 70M complainers, 1M spambots and bot clickers, 3,500+ disposable domains monitored daily.
- **25 free credits every day** on every account, no card required.
- **Rich verdicts.** 14 verdicts in 3 groups, each with a recommended action, plus free-provider, role-account and typo flags.
- **No email is sent.** The SMTP conversation stops before any message is transmitted.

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

Real example, a 27,850-address B2B list: 150 spamtraps (0.5%), 76 complainers and 24 spambots, none of which a basic valid/invalid check would remove.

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

## Links

- Pricing: https://smtping.com/pricing
- API docs and full verdict reference: https://smtping.com/docs
- Node, Python and PHP SDKs, MCP server: https://smtping.com/docs
- Blog: https://smtpedia.com
