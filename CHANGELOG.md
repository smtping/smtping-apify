# Changelog

## 1.1.0 (2026-12-09)

- New `mode` input: `verify` (default, unchanged), `offline` and `catchall`.
- `offline`: POST /verify/offline per address. 1 credit for a reject or an earlier verdict, free when unknown.
- `catchall`: POST /checks/catchall once per domain, every row of that domain gets the answer. 1 credit, free when cached or unknown. Bare domains accepted as input lines.
- Rows of the new modes carry the API fields unchanged; new `offline` and `catchall` dataset views.
