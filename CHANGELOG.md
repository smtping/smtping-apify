# Changelog

## 1.2.0 (2026-12-10)

- Bulk jobs (verify mode, from the bulk threshold): the run status message now reads "400 of 1,000 verified, 600 left" from the API's processed, total and remaining counts, and "Preparing, position N" while the job waits to start. Older jobs without a total use the number of addresses sent, then the percentage.
- Each new progress message is also written to the run log.
## 1.1.0 (2026-12-09)

- New `mode` input: `verify` (default, unchanged), `offline` and `catchall`.
- `offline`: POST /verify/offline per address. 1 credit for a reject or an earlier verdict, free when unknown.
- `catchall`: POST /checks/catchall once per domain, every row of that domain gets the answer. 1 credit, free when cached or unknown. Bare domains accepted as input lines.
- Rows of the new modes carry the API fields unchanged; new `offline` and `catchall` dataset views.
