# Changelog

## 1.3.1 (all actors)

- Every address of the file is read as it is written: `o'brien@example.com` was read as `brien@example.com`. Addresses with accents or an international domain, `mailto:` links, addresses separated by `|`, and UTF-16 files (Excel "Unicode text") are read too.
- `Jo <jo@example.com>` in the emails field is read as `jo@example.com`.
- The four checkers say how many addresses were left out above 100,000. They used to leave them out without a message.

## 1.3.0 (2026-12-17)

- New verdict `risky` (group `judgement`): We tried to check this mailbox, but its mail server could not be reached, refused our check, or accepted the address without any proof. It may exist or not. Kept by the `safe_judgement` filter. Charged like every verdict. Only unknown is free.
- `unknown` now only means that the address could not be checked this time. It stays free.
- New row fields, shown in the Results view:
  - `catchAllDomain` (`yes`, `no`, `unknown`): whether the domain accepts every address. `catchAllResolved` (true or false): whether the domain is catch-all and the address still got a clear verdict, valid or invalid. Both are missing or null on older results, which means "not known".
- New counts in `SUMMARY`: `catchAllResolvedValid` and `catchAllResolvedInvalid`, already included in the valid and invalid counts. Left out when not known.
- `valid_catchall` is retired: the API no longer returns it. Such an address is now `catchall` (judgement band) when it could not be confirmed, or `valid` or `invalid` with `catchAllResolved` true when it was. Older results that still carry it are read as before, in the safe band. There are 14 verdicts in total.
- No input was removed or renamed.

## 1.2.0 (2026-12-10)

- Bulk jobs (verify mode, from the bulk threshold): the run status message now reads "400 of 1,000 verified, 600 left" from the API's processed, total and remaining counts, and "Preparing, position N" while the job waits to start. Older jobs without a total use the number of addresses sent, then the percentage.
- Each new progress message is also written to the run log.
## 1.1.0 (2026-12-09)

- New `mode` input: `verify` (default, unchanged), `offline` and `catchall`.
- `offline`: POST /verify/offline per address. 1 credit for a reject or an earlier verdict, free when unknown.
- `catchall`: POST /checks/catchall once per domain, every row of that domain gets the answer. 1 credit, free when cached or unknown. Bare domains accepted as input lines.
- Rows of the new modes carry the API fields unchanged; new `offline` and `catchall` dataset views.
