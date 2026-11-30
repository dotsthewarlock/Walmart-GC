# Active context — GC Wallet

Read [agent rules](../AGENTS.md), [architecture](ARCHITECTURE.md),
[M3 decisions](M3_DESIGN_DECISIONS.md), [roadmap](ROADMAP.md) and
[QA](QA_TEST_CHECKLIST.md). GitHub is the sole durable project authority.

## H1.1 — One-shot diagnostic completeness hotfix

**NEW SESSION · D-Deploy · imp/go · AUTHORIZED**, received 2026-11-30 16:17 UTC
from Master Architecture. Expected/actual clean main baseline:
`e63bf1c0623b4534e68c48eb45b39fad5e8abb0c`. PR #268's final technical closure,
release evidence and explicit writer return actually read. Sole writer: session
`e6a84272-e860-40b6-b388-111a9a403752` in the existing Codespace. Session inventory
and remote main checked: F1 has not started; F1 remains held. No competing writer.

| Assignment | Route / scope | Writer / state / next action |
| --- | --- | --- |
| H1.1 | Master → D-Deploy → Master; complete meaningful bounded diagnostic evidence and exact fixed failure reasons | Session above; AUTHORIZED; focused implementation/tests, independent exact-candidate read-only review, required CI, protected expected-head merge, existing Wallet/Dev publication, hosted verification, cleanup and explicit writer handback |

Configuration: model GPT-6; actual variant/thinking unknown; workspace-write,
Auto-Review. Git metadata/network require authorized sandbox escalation. Full H1.1
cycle and read-only independent review explicitly authorized; no dependencies.
Required failure acceptance: primitive/nested allowlists and private canaries;
exact source reasons without inferred causes; meaningful action/guard/transition/
completion/failure/recovery evidence; at most 256 events and 64 KiB serialized UTF-8;
bounded repetition/failure summaries and overflow; offline export, clipboard
fallback and absent runtimes; diagnostics failure preserves product behavior.
Export runs no checks, tests, sync or requests. Preserve H1 and C1–C4 safeguards.
F1–F3, functional corrections, integration expansion, Worker/schema/infrastructure,
Stable, new permissions and live merchant/private/Google testing remain deferred.
Stop at independent H1.1 closure. Technical closure, Master assessment and native
acceptance remain separate. Receipt of this assignment is confirmed here; actual
Master receipt of the eventual return is separate. H1 is technically closed with
writer returned in PR #268 (main baseline above, Dev 1.0.11).
Compact execution timestamps use `YYYY-MM-DD HH:mm UTC`.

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
