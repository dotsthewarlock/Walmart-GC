# Active context — GC Wallet

Read [agent rules](../AGENTS.md), [architecture](ARCHITECTURE.md),
[M3 decisions](M3_DESIGN_DECISIONS.md), [roadmap](ROADMAP.md) and
[QA](QA_TEST_CHECKLIST.md). GitHub is the sole durable project authority.

## Current baseline and reservation

Production main `42228278668ea882257e65f903f927f8c64a101a`, Wallet + Companion Dev 1.0.13,
[F1 PR #270 terminal closure](https://github.com/dotsthewarlock/Walmart-GC/pull/270#issuecomment-7290531408).
F1 is technically CLOSED and its sole writer explicitly RETURNED to Master.
The PR supersedes the former AUTHORIZED reservation; no active F1 writer remains.
Master acceptance and native operational acceptance are separate and not inferred.
The native rejection/interruption, unavailable-fill, ChromeOS/device and clipboard
acceptance prerequisite remains mandatory before F2. No F2/F3/C5 authorization.

G0 Governance & Baseline Reconciliation is scoped to existing governance documents
only; its unmerged candidate and actual review/hosted acceptance disposition belong
in [PR #274](https://github.com/dotsthewarlock/Walmart-GC/pull/274). No production publication is authorized. G1 remains proposed
and requires a separate SPEC and GO. Preserve [PR #271](https://github.com/dotsthewarlock/Walmart-GC/pull/271)
(Checkout Assist) and [PR #272](https://github.com/dotsthewarlock/Walmart-GC/pull/272)
(scope-aware validation); neither is authorized for modification or merge by G0.
Independent review and mandatory CI remain release gates; effective enforcement
remains partially unverified (branch-protection API 403). See [agent rules](../AGENTS.md).

## Accepted evidence

F1 exact reviewed candidate `5475f0ddcdf977a9187246fc5efedcd7bf5eb8e5`;
[PR CI](https://github.com/dotsthewarlock/Walmart-GC/actions/runs/46473401843),
[main CI](https://github.com/dotsthewarlock/Walmart-GC/actions/runs/46474739649),
[Pages](https://github.com/dotsthewarlock/Walmart-GC/actions/runs/46474739724)
and hosted asset verification passed. See PR #270 for writer return, evidence
and native prerequisites. Preserve ordinary rejection recovery, selected-row
manual fallback, save acknowledgement, pacing, challenge guards, attribution
and uncertainty fences; no automatic retry.

P0.2 (#261), P1.2 (#262), P3.1 (#263), R1 (#255), R2 (#256) and C1–C3
(#264–266) remain Master-accepted. C4 (#267), H1 (#268), H1.1 (#269) and F1
(#270) are technically closed with writer returned; native acceptance remains
separate. Historical assignments and release evidence belong in their PRs and
Git history; reuse applicable regressions. No obsolete writer reservation.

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
