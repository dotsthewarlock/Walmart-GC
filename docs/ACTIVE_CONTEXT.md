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
in its milestone PR. No production publication is authorized. G1 remains proposed
and requires a separate SPEC and GO. Preserve [PR #271](https://github.com/dotsthewarlock/Walmart-GC/pull/271)
(Checkout Assist) and [PR #272](https://github.com/dotsthewarlock/Walmart-GC/pull/272)
(scope-aware validation); neither is authorized for modification or merge by G0.
Independent review and mandatory CI remain release gates; effective enforcement
remains partially unverified (branch-protection API 403). See [agent rules](../AGENTS.md).

## F1 — technically closed; writer returned

Released main `42228278668ea882257e65f903f927f8c64a101a`, candidate
`5475f0ddcdf977a9187246fc5efedcd7bf5eb8e5`.
[Final PR CI](https://github.com/dotsthewarlock/Walmart-GC/actions/runs/46473401843),
[main CI](https://github.com/dotsthewarlock/Walmart-GC/actions/runs/46474739649) and
[Pages](https://github.com/dotsthewarlock/Walmart-GC/actions/runs/46474739724)
passed; independent review and hosted descriptor/artifact/shell verification
are recorded in PR #270. Reuse that evidence; no retrospective rerun.
Ordinary form clearing permits a fresh explicit identical rejection while retained
signals, attribution and uncertainty stay fenced. Manual fallback pauses capture
and progression on the selected row, retaining save acknowledgement. Existing
pacing, challenge guards, shared extension/bookmarklet parity and no automatic
retry remain intact. No Stable promotion or live private/merchant/Google testing.

## H1.1 — technically closed; writer returned

PR #269 released main `e1ba19ea0a26f822b868bf1676f1dcc4ff9be242`, Dev 1.0.12.
Final technical disposition and explicit writer return actually read in comment
7285252354. Exact-candidate independent review, required PR/main CI, Pages and
hosted verification passed. Reuse that evidence; native acceptance remains separate.
H1 is technically closed in PR #268, Dev 1.0.11. Historical assignments and full
release evidence belong in their PRs; F1 above supersedes their reservations.
Compact execution timestamps use `YYYY-MM-DD HH:mm UTC`.

## C4 — technically closed; writer returned

PR #267 released main `a21088745e3c99baf3f4d7bcae34be1485b3efe7`, Dev 1.0.10.
Exact review, required PR/main CI, Pages and hosted hashes passed; explicit writer
handback actually read. Native acceptance reported issues and remains separate.
The following reservation is historical and superseded by F1 terminal closure.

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
Native acceptance remains separate. C4 historically resumed this same session/checkpoint under
its then-authorized scope; this is not a current reservation. Historical execution evidence stays in PR #266.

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
