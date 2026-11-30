# Active context — GC Wallet

Read [agent rules](../AGENTS.md), [architecture](ARCHITECTURE.md),
[M3 decisions](M3_DESIGN_DECISIONS.md), [roadmap](ROADMAP.md) and
[QA](QA_TEST_CHECKLIST.md). GitHub is the sole durable project authority.

## C2 — Merchant Response Integrity

**NEW SESSION · D-Companion · imp/go · AUTHORIZED**, received 2026-11-30
from Master Architecture. Expected/actual clean main:
`78bb9e4a7d962bcaf3badc9ca98f51900cde381b`.
Session `27f50a6d-5890-4e60-8b93-f1d97c7fb618` is sole writer on
`fix/c2-merchant-response-integrity`; session inventory shows prior C1 writer idle.
PR #264 explicit writer handback was read; C1 is technically closed and
Master-accepted through this assignment. Native acceptance remains separate.

| Assignment | Route / scope | Writer / state / next action |
| --- | --- | --- |
| Revised C2 | Master Architecture → D-Companion → Master; shared merchant rejection, attempt correlation, retained exact-row recovery | Session above; AUTHORIZED; synthetic reproduction, lean implementation, read-only independent review, required CI, expected-head protected merge, synchronized Dev publication/verification, cleanup and explicit writer handback |

Configuration: actual model/thinking unknown; existing Codespace, workspace-write,
Auto-Review. Commit/push/one PR and the release actions above are authorized.
Required failure acceptance is in QA. Native DOM is unavailable; use invented
credentials and inert synthetic fixtures, narrow selectors and conservative
classification. No live merchant/Google calls, dependencies, Wallet/Worker/schema/
infrastructure changes or Stable promotion. Relevant canonical contracts and C1
return actually read; no additional migration coverage claimed.
Previous C2 bookmarklet assignment was not dispatched and is superseded.
C3 lifecycle/identity, C4 Wallet integration, C5 integrated native acceptance and
subsequent cohesive Wallet UX remain unauthorized. Stop at verified C2 closure.

## C1 — technically closed and Master-accepted

Released main `78bb9e4a7d962bcaf3badc9ca98f51900cde381b`,
[PR #264](https://github.com/dotsthewarlock/Walmart-GC/pull/264).
Independent review, integrated CI, Dev 1.0.7 publication and hosted digest checks
passed; exact evidence and explicit writer handback belong in that PR. Reuse C1
popup and transport regressions. Native ChromeOS acceptance remains separate.

## Accepted prior work

P0.2 (#261), P1.2 (#262), P3.1 (#263), R1 (#255) and R2 (#256) remain accepted
baselines. Their PRs and Git history own historical execution/source/release
evidence; reuse existing contracts and unaffected regressions. Canonical authorities
retain architecture, product decisions, roadmap and QA. Technical release,
Master acceptance and native user acceptance are separate dispositions.

## Production continuity and acceptance

Accepted P2.0 Worker version: `58f34f01-4537-4247-b1c0-a05e186d953c` (PR #260), with existing namespace,
bindings, migration and privacy preserved. Checked-in Wrangler activation stays
fail-closed (`SYNC_ACTIVATION_BLOCKED="true"`); the existing active deployment is
unpaused (`false`). Do not replace that deployed configuration during unrelated work.
The existing Pages workflow publishes the Wallet and matching Dev Companion.

Previously accepted Google principal/ownership and infrastructure checks remain
accepted. R1 private acceptance is user-confirmed. R2 genuine merchant/clipboard,
native browser/device acceptance remains user-performed; synthetic and inert
hosted checks establish only their stated scope. No live OAuth/Sheet/merchant calls
are authorized for synthetic verification.
