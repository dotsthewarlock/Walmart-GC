# Active context — GC Wallet

Read [agent rules](../AGENTS.md), [architecture](ARCHITECTURE.md),
[M3 decisions](M3_DESIGN_DECISIONS.md), [roadmap](ROADMAP.md) and
[QA](QA_TEST_CHECKLIST.md). GitHub is the sole durable project authority.

## C3 — Companion Lifecycle and Identity

**EXISTING SESSION · D-Companion · imp/go · AUTHORIZED**, received 2026-11-30
from Master Architecture. Expected/actual clean main baseline:
`41171da2938191b599ee6ee48e62b6cf78b3da18`. PR #265's explicit C2 writer
handback was read. Session `e37eb548-5f5f-40e7-a16e-ac13e3b3dc4f` is the sole
writer; session inventory shows no competing writer.

| Assignment | Route / scope | Writer / state / next action |
| --- | --- | --- |
| C3 | Master Architecture → D-Companion → Master; exact rejection wording, recoverable lifecycle, launcher ownership, passive presentation and canonical identity | Session above; AUTHORIZED; implement, synthetic verification, read-only exact-candidate review, required CI, protected expected-head merge, synchronized Dev publication/verification, cleanup and explicit writer handback |

Configuration: model GPT-6; actual model variant/thinking unknown; existing
Codespace, workspace-write, Auto-Review. One branch/PR, commits/pushes and the full
release cycle above are explicitly authorized. No dependencies, live merchant or
Google calls, Stable promotion, C4/C5 execution, Worker/schema/protocol/infrastructure
changes or Wallet redesign. Only invented credentials and inert fixtures. Native
DOM/device acceptance remains separate. Stop at C3.

## C2 — technically closed and Master-accepted

PR #265 released main `41171da2938191b599ee6ee48e62b6cf78b3da18`, Dev 1.0.8.
The explicit writer return and exact review/CI/publication evidence were read;
the C3 assignment accepts that baseline. Native acceptance remains separate.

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
