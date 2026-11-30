# Active context — GC Wallet

Read [agent rules](../AGENTS.md), [architecture](ARCHITECTURE.md),
[M3 decisions](M3_DESIGN_DECISIONS.md), [roadmap](ROADMAP.md) and
[QA](QA_TEST_CHECKLIST.md). GitHub is the sole durable project authority.

## C1 — Extension Usability

Master Architecture → D-Companion → Master; NEW SESSION; imp/go; AUTHORIZED,
received 2026-11-30. Expected/actual clean main:
`f04387ec2a0d9632a226a519fa466dc519d9c54f` (P3.1, PR #263).
Session `2b30be6f-3424-4012-bde7-43ab7501eda7` is the sole writer on
`fix/c1-extension-usability`; session inventory confirms no competing writer.
Prior writer returned; Master acceptance of P3.1 received with this assignment.

| Assignment | Route / scope | Session / writer | State / next action |
| --- | --- | --- | --- |
| C1 | Master Architecture → D-Companion → Master; extension popup sizing and existing launch controls | Session above owns writes; independent review read-only | AUTHORIZED; reproduce packaged popup, localized correction, review, required CI, expected-head protected merge, Dev publication/verification, cleanup and explicit writer handback |

Configuration: actual model/thinking unknown; existing Codespace, workspace-write,
Auto-Review. Implementation, routine corrections, independent read-only review,
commit/push/one PR, protected merge, Dev publication and cleanup are authorized.
No dependencies, Worker/infrastructure changes, Stable promotion, live merchant
testing, C2 bookmarklet correction, C3 transfer correction or Wallet redesign.
Required acceptance: no horizontal clipping, reachable controls, constrained
viewport and light/dark usability, preserved launch/diagnostic/fallback behavior,
queue/results continuity and extension isolation; matching hosted Dev ZIP,
version, source revision and hashes. Native ChromeOS acceptance remains separate.
Source access: supplied assignment and relevant canonical authorities actually read.
C1 → C2 → C3 → C4 is the remaining sequence; only C1 is authorized. Later scope
requires a separate assignment; no detailed C4 scope is inferred.

## P3.1 — technically closed and Master-accepted

Released main `f04387ec2a0d9632a226a519fa466dc519d9c54f`,
[PR #263](https://github.com/dotsthewarlock/Walmart-GC/pull/263).
Prior writer returned; Master acceptance received through the C1 assignment.
The historical reservation below is superseded by C1; reuse accepted evidence.

Master Architecture → D-UX; NEW SESSION; imp/go; AUTHORIZED, received 2026-11-28.
Expected/actual clean main: `859b932474a45278252e21115b2723ea62dc1767`.
Session `94309517-34d8-47ed-9df6-ab3b98b40d48` is the sole writer on
`feat/p31-simple-card-acquisition`; session inventory confirms no competing writer.
P1.2 is technically closed and Master-accepted; PR #262 records prior writer
handback. Reuse that accepted evidence.

| Assignment | Route / scope | Session / writer | State / next action |
| --- | --- | --- | --- |
| P3.1 | Master Architecture → D-UX → Master; direct single-card acquisition | Session above owns writes; independent technical review read-only | AUTHORIZED; implement, verify exact candidate, required CI, protected merge, Wallet release, hosted synthetic verification, cleanup and explicit writer handback |

Configuration: model/thinking unknown; existing Codespace, workspace-write,
Auto-Review. Full implementation, routine corrections, independent review,
commit/push/one PR, normal protected merge, production Wallet release and safe
cleanup are explicitly authorized. No Worker redeployment, schema/protocol or
infrastructure change, runtime dependencies, live private/merchant tests, Stable
promotion or subsequent milestone. Required acceptance includes transaction
abort/retry, repeated/concurrent additions, pre-paint context fencing and stale
completion isolation, offline reload/online confirmation and recovery protection.
Source access: supplied assignment and canonical authorities actually read.
Technical delivery, Master architectural acceptance and native acceptance remain
separate. Sequence: P3.1 → integrated functional acceptance → cohesive UX refactoring;
later milestones remain unauthorized.

## P1.2 — technically closed and Master-accepted

Released main `859b932474a45278252e21115b2723ea62dc1767`,
[PR #262](https://github.com/dotsthewarlock/Walmart-GC/pull/262).
Prior writer explicitly handed back authority; Master acceptance received through
the P3.1 assignment. The historical authorization below is superseded by P3.1.

Received from Master Architecture → D-UX on 2026-11-28; action imp/go,
AUTHORIZED. Expected/actual clean main:
`1720a5fda576a4a6d61ad61c5a27b0b6f1f64477`. This fresh DEV session
`32399722-5e9f-4fa6-ab46-063072cdf291` is the sole writer on
`feat/p12-contextual-verification`; session inventory shows no competing writer.
P0.2 is technically closed and Master-accepted; prior writer handback is received
through this assignment. Reuse its evidence rather than reopening its audit.

| Assignment | Route / scope | Session / writer | State / next action |
| --- | --- | --- | --- |
| P1.2 | Master Architecture → D-UX → Master; contextual Manual task and two P0.2 residual corrections | Session above is sole writer; independent technical reviewers read-only | AUTHORIZED; implement, validate/review exact candidate, required CI, protected merge, Wallet release, hosted synthetic checks, cleanup and explicit writer handback |

Configuration: requested fresh Sol / Medium; actual model and thinking unknown.
Existing Codespace, workspace-write, Auto-Review. Full implementation, routine
corrections, independent technical review, commit/push/PR, required CI, normal
protected merge, production Wallet publication, hosted synthetic verification and
safe cleanup are explicitly authorized. No Worker redeployment, infrastructure,
schema/protocol changes, runtime dependencies, live private-account/merchant tests,
Companion Stable promotion, Checkout Undo, single-card Companion or P3.1.

Required: direct Checkout Verify Balance through the existing controller/Manual
inventory command; saved context/generation/card/version resolution; retained
general drafts/progress/Batch state; durable success or explicit cancellation;
identity-based safe return; workflow/card/version-bound observation retries and
saved-context/credential/action checks before delayed clipboard fallback.
Acceptance is recorded in QA. Native and Master acceptance remain separate.
Source access: supplied assignment and applicable canonical contracts actually read.

## P0.2 — technically closed and Master-accepted

Received from Master Architecture in the existing fresh D-UX session on
2026-11-28, including the completed continuation. Expected/actual main:
`e67a28a9dea37097ea57cc6400e8b3561c8adfd1`; checkout clean. Prior D-UX
confirmed P2.0 technical return and explicit writer handback in PR #260;
its session is idle. Accepted R1–P2.0 evidence is reused, not reopened.
Independent read-only review receipt/availability confirmed in this session;
no writer authority was transferred. Current-read failure reporting and clipboard
focus findings were corrected; final candidate review/CI/release evidence belongs
in the milestone PR.

| Assignment | Route / scope | Session / writer | State / next action |
| --- | --- | --- | --- |
| P0.2 | Master Architecture → D-UX → Master | Prior session `8bab1894-dc3d-4207-a070-d9513a29d560`; writer returned in PR #261 | CLOSED; technically released at `1720a5f`, Master acceptance received with P1.2 assignment; reuse evidence |

Execution: resume / imp, existing Codespace, workspace-write with Auto-Review.
Requested GPT-6.2 if available, Medium; actual model/thinking unavailable and
unknown. Allowance covers complete P0.2 implementation, routine corrections,
local checks, independent review, commit/push/PR, required CI, normal protected
merge, Wallet publication, hosted synthetic verification and safe cleanup.
Preserve the unaffected proof-aware Worker and production configuration.

Scope: App-lifetime verification ownership; pre-paint context fencing; bind
selection, Manual progress, Batch previews/transfer, feedback and busy ownership
to context/generation/workflow. Preserve valid same-context drafts, explicit
Manual/Companion continuity, offline operation, durable commits and P2.0 semantics.
No redesign, broad App rewrite, P1.2, standalone A4, runtime dependency, global
store, infrastructure/schema/protocol changes, live private/merchant testing or
Companion Stable promotion. Required sequence: P0.2 → P1.2 → P3.1 → integrated
functional acceptance → cohesive UX refactoring; later stages are not authorized.
Technical closure, Master architectural acceptance and native acceptance remain
separate dispositions. Source access: both supplied P0.2 messages and applicable
canonical contracts read; no inaccessible source is claimed read.

## P2.0 — technically released; writer returned

Released at `e67a28a9dea37097ea57cc6400e8b3561c8adfd1`,
[PR #260](https://github.com/dotsthewarlock/Walmart-GC/pull/260). Independent
review, PR/main CI, Wallet publication and hosted synthetic checks passed.
Proof-aware Worker `58f34f01-4537-4247-b1c0-a05e186d953c` was deployed first.
Prior D-UX explicitly released writer authority; native/architecture acceptance
remain separate. Historical authorization below is superseded by P0.2.

P2.0 scope/contracts remain in Architecture/M3/QA; exact evidence and prior
execution configuration remain in PR #260. The prior session read its supplied
assignment and canonical authorities, but no local feasibility report or original
Revision 2 attachment; no additional source-migration claim is made here.

## P0.1 — released lifecycle correction and governance consolidation

Technical release closed at main `ddf8236760de7c25b7410561d2338e6bee83f064`,
[PR #259](https://github.com/dotsthewarlock/Walmart-GC/pull/259). The P2.0
assignment supersedes its stale active reservation. Native user acceptance and
A-UX/Master assessment remain separate; exact release evidence belongs in that PR.

Assigned by A-UX to D-UX from main
`6527173765650b99e95024af198d3b35cc53ceff` (released P1.1). Correct Checkout
cross-context transient state, late save/copy/timer feedback and contextual return
identity. Preserve same-context drafts, transactional fences, R2 continuity, shared
navigation and offline operation. No independent scroll redesign or subsequent
feature milestone is authorized. Acceptance is defined in [QA](QA_TEST_CHECKLIST.md).

Implementation, canonical governance consolidation, independent candidate review,
required CI, commit/push/PR, protected merge, Wallet production release, hosted
verification and safe cleanup are explicitly authorized. Preserve production
configuration, the unaffected Worker and Companion Stable. Reuse retained
`test-results/p01` investigation fixtures/logs; five scenarios already established
the defects and stale-save rejection. They are evidence input, not an authority.

Source limitation: `ai-first-arch-dev-cycle-handoff.md` Revision 2 was not supplied
at an accessible local path or attachment. Its contents have not been read or
claimed as migrated. The explicit conventions supplied in A-UX's assignment are
adopted in [agent rules](../AGENTS.md) and [Architecture](ARCHITECTURE.md#master-and-subordinate-architecture-streams),
preserving stronger GC Wallet safeguards. Source-dependent reconciliation remains
blocked pending access; it does not block the authorized privacy correction.

## P1.1 — released Unified Wallet Navigation

Authorized from main `3366acf` ([R2 correction #257](https://github.com/dotsthewarlock/Walmart-GC/pull/257)):
integrate Cards, Checkout and Balance Check in the shared M3 shell using existing
components and App-lifetime controllers. Preserve merchant totals, private sync
status/Settings, selection/filters/scroll, drafts/progress, contextual return,
explicit flagged entry, account fencing, offline operation and passive checkout.
Lifecycle failure acceptance is recorded in [QA](QA_TEST_CHECKLIST.md).

Implementation, independent review, required CI, commit/push/PR, normal protected
merge, Wallet production publication, hosted verification and safe cleanup are
explicitly authorized. Keep existing production configuration and the unaffected
Worker deployed; no Companion Stable promotion. Standalone A4, single-card check
enhancements, Checkout Undo, new stores/dependencies, schema/protocol/infrastructure
changes and unrelated redesign remain excluded. Exact candidate/release evidence
belongs in the milestone PR. Master Architecture assessment and native acceptance
remain separate from Codex's technical closure; see the
[stream handoff protocol](ARCHITECTURE.md#master-and-subordinate-architecture-streams).

## Accepted baseline

R1 is user-accepted at main `78175c7f542d1928217bad30a2a70711c2508b6e`,
[PR #255](https://github.com/dotsthewarlock/Walmart-GC/pull/255). Do not reopen R1.
Its record-level MERGE / FLAG / QUARANTINE correction and evidence retirement are
preserved. Exact R1 review, integrated CI, Worker and hosted release evidence are
in that PR. The synthetic 621-card/285-entry fixture is not private inventory data.

Released boundaries remain: Settings A1 (#247), Cards A2 (#248), Checkout A3 (#249),
installation/offline shell (#250), and R1 recovery (#251–255). Dedicated A4 is
indefinitely deferred. React 19 / Vite / Tailwind, one IndexedDB inventory authority,
one synchronization engine, the existing same-origin Worker/DO and private owned
Sheet remain. No new infrastructure or runtime dependencies are approved.

## R2 — unified verification and direct Companion integration

R2 shipped at main `bf6aed0`, [PR #256](https://github.com/dotsthewarlock/Walmart-GC/pull/256).
The authorized corrective release preserves `77c93ee` (Manual controls locked
until asynchronous selection completes), isolates Manual reselection from damaged
Batch state, refreshes flagged entry and completes source consolidation. One PR
is the preferred release unit; necessary authorized corrections remain allowed.
The R2 scope remains repository-first documentation
consolidation, shared Manual/Companion selection and App-lifetime session state,
and narrowly scoped explicit extension transport using Batch v1. Preserve flagged
priority, eligible used cards, provisional zeros, drafts/progress/contextual return,
transaction completion, existing observation validation and R1 retirement.

Direct requests/results remain explicit. Validate authorized origin, sender frame
and document, message type/version and session correlation. Credentials stay
in memory, never URLs/logs/persistent transport storage. Import never starts a
merchant check. Existing foreground start, targets 10/25/50, 1,400 ms pacing,
challenge/timeout/visibility stops, Manual and TSV/bookmarklet fallback remain.
Wallet previews and explicitly applies verified observations through existing commands.
The shared source and Dev distribution remain; no Stable promotion.

Implementation, independent technical review, required CI, commit/push/PR,
protected merge, Wallet production and Dev Companion release, hosted verification
and safe cleanup are user-authorized. Preserve production configuration and avoid
redeploying an unaffected Worker. Exact candidate, release and migration-source
coverage evidence belongs in the R2 PR, not a parallel handoff.

The user substituted the accepted repository/PR #255, explicit R1 acceptance,
permanent Project instructions and five existing Project source documents for the
unavailable separately named snapshot. Only actually accessed source input can
establish migration completeness; preserve newer repository contracts over older
source requirements. All five source documents were read in full through the
temporary ChatGPT Space Page supplied by the user: Project instructions,
architect handoff, architecture, roadmap and transfer contract. The user reports
GPT matched the original ZIP; Codex read the Page, not that ZIP. Their unique
durable decisions are consolidated into the existing authorities, with deferred
product/UX decisions restored in Roadmap/M3. The Page is historical input, not
an ongoing authority. Exact coverage and release evidence belong in the corrective
PR. GPT retains architecture, roadmap and independent assessment;
Codex implements and verifies the authorized milestone.

## Production continuity and acceptance

R1 Worker version: `65f12ad3-ff4e-46c6-8b4f-7fd4206b2eb7`, with existing namespace,
bindings, migration and privacy preserved. Checked-in Wrangler activation stays
fail-closed (`SYNC_ACTIVATION_BLOCKED="true"`); the existing active deployment is
unpaused (`false`). Do not replace that deployed configuration during unrelated work.
The existing Pages workflow publishes the Wallet and matching Dev Companion.

Previously accepted Google principal/ownership and infrastructure checks remain
accepted. R1 private acceptance is user-confirmed. R2 genuine merchant/clipboard,
native browser/device acceptance remains user-performed; synthetic and inert
hosted checks establish only their stated scope. No live OAuth/Sheet/merchant calls
are authorized for synthetic verification.
