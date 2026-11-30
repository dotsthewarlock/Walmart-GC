# Active context — GC Wallet

Read [agent rules](../AGENTS.md), [architecture](ARCHITECTURE.md),
[M3 decisions](M3_DESIGN_DECISIONS.md), [roadmap](ROADMAP.md) and
[QA](QA_TEST_CHECKLIST.md). GitHub is the sole durable project authority.

## H1 — Lean sanitized support diagnostics

**NEW SESSION · D-Deploy · imp/go · AUTHORIZED**, received 2026-11-30 15:21 UTC
from Master Architecture via returned C4. Expected/actual clean main baseline:
`a21088745e3c99baf3f4d7bcae34be1485b3efe7`. PR #267 final C4 handback and release
evidence actually read. Sole writer: fresh chat `6b26cb30-05bb-47e0-aafb-e3650ea75fa2`
within host session `eaa8de6a-5130-4b99-b65f-ba0204f8dcce`; parent C4 is read-only.
Inventory rechecked: no other writer. [Receipt acknowledgement](https://github.com/dotsthewarlock/Walmart-GC/pull/267#issuecomment-7283174382)
posted to the parent handback PR after the chat tool did not return within a bounded
wait. Actual parent/Master acknowledgement remains separate.

| Assignment | Route / scope | Writer / state / next action |
| --- | --- | --- |
| H1 | Master → D-Deploy → Master; bounded memory-only sanitized support exports in Wallet and Companion | Fresh chat above; AUTHORIZED; implement, focused privacy/failure tests, independent exact-candidate read-only review, required CI, expected-head protected merge, existing Wallet/Dev publication, hosted verification, clean main and explicit writer handback |

Configuration: existing Codespace, workspace-write/Auto-Review; model variant and
thinking unknown. Full H1 cycle explicitly authorized, no new dependencies.
Required failure acceptance: strict allowlists at collection/export; private canaries
absent; bounded evidence; offline/absent Companion useful; clipboard denial offers
download; export causes no network, tests or inventory mutation; diagnostics failure
preserves normal operation. Independent local exports are sufficient if aggregation
would expand transport. F1–F3, integration expansion, merchant/workflow corrections,
Worker/schema/infrastructure, Stable and live private testing remain deferred.
Stop at H1 closure. Compact execution timestamps use `YYYY-MM-DD HH:mm UTC`.

## C4 — technically closed; writer returned

PR #267 released main `a21088745e3c99baf3f4d7bcae34be1485b3efe7`, Dev 1.0.10.
Exact review, required PR/main CI, Pages and hosted hashes passed; explicit writer
handback actually read. Native acceptance reported issues and remains separate.
The following reservation is historical and superseded by H1 above.

**NEW SESSION · D-Companion · imp/go · AUTHORIZED**, received 2026-11-30
from Master Architecture. Expected/actual clean main baseline:
`5d95be710d704d43a18f639d6ff79e215d92e88d`. PR #266's explicit C3 writer
handback and release evidence were read. Session
`eaa8de6a-5130-4b99-b65f-ba0204f8dcce` is the sole writer; session inventory
shows no competing writer. C1–C3 are functionally Master-accepted by this assignment.

| Assignment | Route / scope | Writer / state / next action |
| --- | --- | --- |
| C4 | Master Architecture → D-Companion → Master; reproduce disabled Send, correct demonstrated availability/correlation/lifecycle/recovery/result gaps | Session above; AUTHORIZED; focused implementation, synthetic verification, independent exact-candidate read-only review, required CI, expected-head protected merge, Wallet/Dev publication, hosted verification, cleanup and explicit writer handback |

Configuration: model GPT-6; actual model variant/thinking unknown; new Codespace
session, workspace-write, Auto-Review. One branch/PR and full delivery cycle are
explicitly authorized. Required: reuse existing owners and Batch v1, preserve
account/document/ref fences, memory-only credentials and explicit actions. Failure
acceptance: unavailable/interrupted Send retains saved requests and exposes End
transfer/TSV recovery; mixed queue/history imports are atomic and request-bound;
stale completion/cancellation cannot affect newer work; ordinary pause/cancel/close
retain recoverable work, explicit disposal releases its reservation; restart/expiry
require explicit recovery; partial/replayed results require preview and atomic Apply.
Use invented identities and inert fixtures only. No dependencies, live merchant or
Google calls, Stable promotion, C5, Worker/schema/protocol/infrastructure changes or
Wallet redesign. Native DOM/device acceptance remains separate. Stop at C4.

## C3 — technically closed and Master-accepted

PR #266 released main `5d95be710d704d43a18f639d6ff79e215d92e88d`, Dev 1.0.9.
Independent exact-candidate review, required PR/main CI and existing Pages/hosted
hash checks passed; explicit writer handback was read. Reuse that accepted evidence.
Native acceptance remains separate. C4 resumes this same session/checkpoint under
unchanged full-cycle authorization; no competing writer or retained test process
was found at resume. Historical execution evidence stays in PR #266.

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
