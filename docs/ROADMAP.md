# GC Wallet roadmap

## Current sequence and holds

P0.2 (#261), P1.2 (#262), P3.1 (#263), C1 (#264), C2 (#265) and C3 (#266)
remain technically closed and Master-accepted. C4 (#267), H1 (#268),
H1.1 (#269) and F1 (#270) are technically closed; reuse their release evidence.
F1 writer handback is recorded in [PR #270 terminal closure](https://github.com/dotsthewarlock/Walmart-GC/pull/270#issuecomment-7290531408).
Native acceptance remains separate. F2/F3/C5 are not authorized.

G0 reconciles baseline and local governance without runtime/workflow/dependency
changes or production publication. G1 is proposed: a separately specified and
authorized hosted-validation modernization, reusing [PR #272](https://github.com/dotsthewarlock/Walmart-GC/pull/272)
at `c5307b512f746c3f15ad328589e43959e489e57e` and
[run 47895291739](https://github.com/dotsthewarlock/Walmart-GC/actions/runs/47895291739)
where applicable. Verify effective enforcement, independent exact-candidate review,
full bootstrap CI, reviewed exact action pins, nonpersistent checkout credentials,
bounded jobs, early preflight, compatible browser identity and supported fallback.
Do not assume headless-only compatibility for packaged extension tests. Preserve
existing Node/dependency/browser identities, full mandatory integrated coverage
and container HOLD; no automatic upgrades. Scope-aware CI is not Quick Deploy
authority. Validate classification, fail-closed fallback and publication scope,
preserve required-check identity, triggers and mandatory pre-publication checks.
Only explicitly authorized low-risk isolated changes may qualify; financial,
sync, credential, uncertain-write and transaction changes require controlled
assessment and safeguards. No parallel validation framework or PR #272 merge
under G0. Checkout Assist remains independent (PR #271).

After the native F1 prerequisite is satisfied and scope separately approved:
F2/F3 Companion reliability, then C5 integrated native acceptance and cohesive
Wallet UX. P3+ acquisition and additional merchants remain future product work.
Historical milestone sections below record prior authorization, not present authority.

## F1 — Standalone check recovery (technically closed)

Released main `42228278668ea882257e65f903f927f8c64a101a`, Wallet and Dev 1.0.13. Final candidate
`5475f0ddcdf977a9187246fc5efedcd7bf5eb8e5` passed independent review and required
PR/main CI; Pages and hosted verification passed. The writer explicitly returned
authority. Preserve F1 ordinary rejection/recovery, selected skip, pause/cancel,
deliberate resume, unavailable fill and explicit Manual fallback safeguards.
No automatic retry, transfer expansion, dependencies, infrastructure, Stable or
live private/merchant/Google tests. Native acceptance is mandatory before F2;
technical closure is not Master or native acceptance. F2/F3/C5 remain excluded.

## H1.1 — One-shot diagnostic completeness (technically closed)

Master's 2026-11-30 16:17 UTC assignment authorizes a focused independent hotfix
from H1's released main `e63bf1c0623b4534e68c48eb45b39fad5e8abb0c` (PR #268).
That historical assignment held F1 until the separate authorization above. Extend existing H1 owners with meaningful
action/guard/transition/completion/failure/recovery evidence and exact established
fixed reasons. Keep 256 memory-only events and a strict 64 KiB UTF-8 report ceiling,
bounded failure/repetition summaries, chronological first-failure retention and
overflow indication. Preserve allowlists, offline local controls, failure isolation
and C1–C4 safeguards. Minimal discoverability only; no functional corrections,
dependencies, permissions, transport expansion, Worker/schema/infrastructure,
Stable promotion or live private/merchant/Google testing. One branch/PR, focused
synthetic tests, independent exact-candidate read-only review, required CI,
protected expected-head merge, existing Wallet/Dev publication, hosted verification,
clean main and explicit writer handback are authorized. Stop at H1.1 closure;
Master assessment and native acceptance remain separate.

## H1 — Lean sanitized support diagnostics (technically closed)

Fresh D-Deploy sole-writer assignment starts at C4's released main
`a21088745e3c99baf3f4d7bcae34be1485b3efe7` (PR #267, Dev 1.0.10).
C4 is technically closed with writer returned; reported C5 native failures motivate
H1 evidence collection, not functional acceptance or further integration work.
Ship one small Wallet/Dev release with offline local sanitized copy/download,
40 memory-only fixed-code events per runtime, strict primitive/nested allowlists,
explicit partial/unavailable components and existing synthetic summaries only.
Independent local Companion exports are the lean fallback; no new transport is
required. Focused canary/failure/no-network tests, independent exact-candidate
review, required CI, protected expected-head merge, existing Wallet/Dev publication,
hosted verification and explicit clean-main writer handback are authorized.
F1–F3, integration expansion, merchant detection/functional/workflow corrections,
new dependencies, Worker/schema/infrastructure, live private tests and Stable
remain excluded. Native acceptance remains separate. Stop at H1 closure.

## C4 — Wallet–Companion Integration (technically closed)

From that exact clean baseline, reproduce disabled Send before changing behavior.
Correct demonstrated availability, exact request/result ownership, mixed queue and
history import, lifecycle reservation disposal, stale completion and explicit
restart/expiry/TSV recovery gaps through the existing verification controller,
BalanceTransfer, transport client/broker and ManualSession. Preserve Batch v1,
account/document/reference fences, bounded worker memory, credential disposal,
partial/replayed observations, preview and explicit atomic Apply. Ordinary
pause/cancel/end-batch/close retain recoverable work; clear/reset/security disposal
release only their own reservation. No automatic transfer or merchant retry.
One branch/PR, focused synthetic validation, independent exact-candidate read-only
review, required integrated CI, normal protected expected-head merge, existing
Wallet/Dev Pages publication, hosted revision/hash verification and cleanup/writer
handback are authorized. No C5 execution, Stable promotion, dependencies,
Worker/schema/protocol/infrastructure changes, live merchant/Google calls or Wallet
redesign. Native acceptance remains separate. Stop at verified C4 closure.

## C3 — Companion Lifecycle and Identity (closed)

Correct exact native rejection wording including “Please try again.” Preserve
correlation and submitted uncertainty. Separate retained cancel/pause/end-batch
from confirmed queue clear/session reset/security disposal. Repair
Dev launch with owned initialization, cancellation/timeout/late-load fencing,
explicit recovery and truthful unavailable Stable. Open the extension overlay
passively, expanded by default, remembering mode and position; toolbar explicitly
reopens the same safe page session. Reuse canonical icon identity and accessible
M3 controls without automatic fill/receive/check/resume. One branch/PR, focused
synthetic tests, independent exact-candidate review, required CI, protected
expected-head merge, synchronized Dev publication/hosted verification and cleanup
are authorized. Exact native DOM/device acceptance remains separate. No C4/C5,
Wallet redesign, dependencies, Worker/schema/protocol/infrastructure changes,
Stable promotion or live merchant calls. Stop at C3.

## C2 — Merchant Response Integrity (closed)

Reproduce inline card/PIN rejection with invented credentials and inert fixtures.
Correct shared adapter interpretation, submitted-attempt correlation/cancellation,
exact selected-row retention/skip and explicit foreground restart. Preserve
positive/zero observation matching, persistence acknowledgement, batch limits,
pacing and transport. No rejection is a monetary observation or proof of an
invalid/exhausted card. No automatic retry, skip, deletion or balance change.
Implement lean modular changes through existing ownership. Independent read-only
exact-candidate review, required integrated CI, normal expected-head protected
merge, synchronized Dev publication/verification and cleanup are authorized.
No live merchant testing, dependencies, Wallet/Worker/schema/infrastructure changes,
Stable promotion or subsequent milestone. Stop at verified C2 closure.

## Subsequent milestones (not authorized)

- C5 — Integrated native acceptance.
- Then cohesive Wallet UX.

## C1 — Extension Usability (closed)

PR #264 records the packaged Chrome action-popup reproduction, localized width
correction, independent review, required CI, Dev 1.0.7 publication and hosted
verification. Preserve its popup, launch, isolation and continuity regressions.
Native ChromeOS acceptance remains user-performed; reuse accepted technical evidence.

## P3.1 — technically closed and Master-accepted

From accepted main `859b932474a45278252e21115b2723ea62dc1767`, add direct single-card
manual entry from populated, empty and filtered Cards through existing M3 fields.
Validate existing Walmart Canada identity, four-digit PIN and exact nonnegative
CAD amount; preserve leading zeros, reject samples and protect existing/recovery
identities. Persist through a narrow transactional add-only command and existing
`csv-recovery` operation (`before: null`), with no protocol/schema extension.
Recorded zero stays active without verification/zero proof. Context/generation
fences own drafts and completion; abort retains retry input. Durable success
returns to Cards preserving filters, sorting, selection and unrelated verification.

Implementation, corrections, exact-candidate independent review, required CI,
commit/push/one PR, normal protected merge, production Wallet release, hosted
synthetic checks, safe cleanup and explicit handback are authorized. Preserve
production configuration and the unaffected Worker. No bulk paste, scanning/OCR,
additional merchant, deletion/CSV redesign, Checkout Undo, broad refactor, global
store, runtime dependency, schema/protocol/infrastructure change, Worker redeploy,
live private/merchant tests or Stable promotion. Master and native acceptance
remain separate from technical delivery; no subsequent milestone is authorized.

## P1.2 — technically closed and Master-accepted

From accepted main `1720a5fda576a4a6d61ad61c5a27b0b6f1f64477`, add a distinct
Checkout Verify Balance action using a temporary Manual task in the existing
verification controller. Resolve saved card/context/generation/version, preserve
valid general Manual drafts/progress and Batch state, save through the existing
inventory command, and return by card identity after durable success or explicit
cancellation. Inaccessible origins return safely to Cards. Update Balance and
Mark Used/Active remain distinct. Bind retry observation times to workflow/card/
version and revalidate saved context/credentials/action before delayed copy fallback.

Implementation, routine corrections, independent exact-candidate technical review,
required CI, commit/push/one PR, normal protected merge, Wallet release, hosted
synthetic verification and safe cleanup/writer handback are authorized. Preserve
production configuration and the unaffected Worker. No single-card Companion,
Checkout Undo, acquisition, broad redesign, global store, runtime dependencies,
schema/protocol/infrastructure change, live private/merchant tests, Stable promotion
or P3.1. Native acceptance and Master architectural acceptance remain separate.

## P0.2 — technically closed and Master-accepted

From accepted main `e67a28a9dea37097ea57cc6400e8b3561c8adfd1`, establish lean
App-lifetime verification ownership, pre-paint context/credential fencing and
context/generation/workflow-bound commands, progress, previews, transfer correlation,
feedback and busy state. Preserve same-context drafts and Manual/Companion/offline
continuity, committed inventory operations and every P2.0 monetary safeguard.
Reuse existing fixtures and components; extract cohesive commands only where useful.

Master explicitly authorized implementation/corrections, local validation,
independent review, required integrated CI, commit/push/PR, normal protected merge,
Wallet production publication, hosted synthetic checks and safe cleanup/writer
handback. Preserve production configuration and the unaffected proof-aware Worker.
No visual redesign, broad App rewrite, standalone A4, P1.2 implementation, global
store, runtime dependency, infrastructure/schema/protocol change, live private or
merchant testing, or Companion Stable promotion. Technical closure, Master
architectural acceptance and native acceptance remain separate.

## Released V0.3 foundation

V0.3 consolidates transactional local persistence, verified account/Sheet binding,
protected per-Sheet coordination, conservative automatic sync, targeted recovery,
shared maintenance and uncertainty verification. Preserve wallet navigation, CSV,
Batch TSV v1 and M3 primitives. See [Architecture](ARCHITECTURE.md) for contracts.

The synchronization foundation and subsequent Batch reliability release are in
production. Previously accepted Google and infrastructure checks and the synthetic
release cycle are recorded in [release readiness](V0.3_RELEASE_READINESS.md).
Ordinary-use production acceptance remains pending.

Batch uses explicit extension transfer or copy/paste, preview and application. No passive clipboard
reads, focus-triggered result detection or clipboard permission prompts.

## R1 — accepted

R1 is user-accepted at main `78175c7`, [PR #255](https://github.com/dotsthewarlock/Walmart-GC/pull/255). Preserve the released record-level MERGE / FLAG / QUARANTINE policy, conservative monetary verification, credentials, migration originals, pending work and uncertain-write fences. R1 is complete and is not reopened by R2. Architecture and QA retain the technical and regression contracts; release evidence stays in the PR.

## R2 — unified verification and direct Companion

One branch/PR combines repository-first governance consolidation, shared Manual and Companion filters/quantity/order/session ownership, retained drafts/progress/navigation, and explicit extension request/result transport using Batch v1. Use the existing inventory commands, ledger, observation validation and R1 retirement. Preserve flagged used/zero selection, ephemeral credentials, strict origin/sender/version/session checks, explicit merchant initiation, foreground 10/25/50 targets and fixed 1,400 ms pacing. Results return to Wallet preview and explicit Apply; Manual and TSV/bookmarklet fallback remain recoverable.

Released in [PR #256](https://github.com/dotsthewarlock/Walmart-GC/pull/256), with
an authorized corrective release for asynchronous reselection, Manual independence,
fresh flagged entry and complete historical-source consolidation. A necessary
corrective release is compatible with the one-PR efficiency preference.

Independent review and required CI precede the user-authorized protected merge, Wallet release and Dev Companion publication. Verify public shell digests, descriptor revision, both artifact hashes and inert transport compatibility. Preserve infrastructure/configuration and leave an unaffected Worker deployed. No Stable promotion, standalone A4, schema change, runtime dependency, background merchant execution, automatic retry or challenge bypass.

## P2.0 — technically released spent reconciliation and refund recovery

Released at `e67a28a9dea37097ea57cc6400e8b3561c8adfd1`,
[PR #260](https://github.com/dotsthewarlock/Walmart-GC/pull/260), with independent
review, integrated PR/main CI and hosted verification. D-UX handed back writer
authority. Proof-aware Worker rollback remains required; native and independent
architectural acceptance remain separate from technical closure.

From main `ddf8236760de7c25b7410561d2338e6bee83f064`, extend existing shared
Manual/Companion selection with used-card reconciliation, 120-day refund watch,
day-120 final checks (30-day priority grace, missed checks never expire), and
bounded historical/missing-date sweeps. Preserve general verification, independent
used state and retained inventory. Optional revision-bound zero proof lives only
in protected evidence; CSV/recorded zeros never imply confirmation. Freshness
defaults to 60 days with 30/60/90 choices; routine/historical quantities default
to 20 and cap at 50. Recover positives through existing commands, explicitly
Mark Active, never create refund transactions or caps. Watch is a workload
heuristic, not refund eligibility. See Architecture/M3/QA for integrated contracts.

Implementation, compatibility validation, independent review, required CI,
commit/push/PR, normal protected merge, Wallet publication, necessary affected
Worker deployment, hosted synthetic verification and cleanup are authorized.
Deploy compatible Worker first; preserve its proof handling on rollback. Preserve
production bindings, unpaused activation, privacy and Companion Stable. No new
infrastructure/runtime dependency, scheduler, automatic checking/retries, separate
archive, merchant policy/accounting system, single-card enhancements, Checkout Undo,
standalone A4, unrelated refactoring or next feature milestone. Return to A-UX;
native acceptance remains separate from technical release closure.

## P0.1 — released lifecycle correction

Released at `ddf8236760de7c25b7410561d2338e6bee83f064` in
[PR #259](https://github.com/dotsthewarlock/Walmart-GC/pull/259).

From released P1.1 main `6527173765650b99e95024af198d3b35cc53ceff`, correct
cross-context Checkout drafts/reveal, late save/clipboard/timer completion and
contextual return identity. Consolidate explicitly supplied ARCH/DEV governance
into existing authorities; the separately named Revision 2 source remains unread
unless accessible. Preserve transactional fences, same-context drafts, R2,
offline operation, production configuration, unaffected Worker and Companion Stable.
Independent review, required CI, protected merge, production release, hosted
verification and safe cleanup are authorized. Native acceptance and A-UX/Master
assessment remain separate. No subsequent feature milestone is authorized.

## P1.1 — Unified Wallet Navigation (released)

From main `3366acf`, integrate Cards, Checkout and Balance Check into one existing
M3 application shell. Preserve domain/state ownership, shared totals/private sync
status/Settings, selection/filters/scroll, drafts/progress, contextual return,
explicit flagged entry, account fencing, offline use and passive checkout.
Reuse R2 verification/transfer and accepted R1 recovery safeguards.

Independent technical review and required integrated CI precede the explicitly
authorized normal protected merge and Wallet production release. Verify the
hosted shell and offline launch; preserve deployed configuration and leave the
unaffected Worker and Companion source/Stable channel unchanged. The existing
Pages workflow still stages the matching Dev descriptor. Exact release evidence
belongs in the milestone PR. Master Architecture receives the
[canonical stream handoff](ARCHITECTURE.md#master-and-subordinate-architecture-streams);
native user acceptance is a separate disposition.

No single-card verification enhancement, Checkout Undo, standalone A4, new state
store/runtime dependency, schema/protocol/infrastructure change or unrelated
redesign. The authorized shell is functional P1.1 work, not a revived A4 audit.

## V0.3 maintenance: lean synchronization and quota recovery

1. PR #240 supplies unchanged KV write suppression and explicit-only Batch clipboard transfer. PR #241 builds on that merge and supplies event-driven automatic sync (3s coalescing, 15s minimum, 5min freshness, no idle polling), manual-only mode, no-op suppression, local Batch preparation/preview and bounded timeout and quota recovery.
2. The matching Worker was deployed before Pages as version `062fca0a-95dc-4a8d-b49a-4fb4428724ef`, retaining the unpaused flag, existing secrets and bindings, migration and privacy configuration. The protected content read and durable commit evidence remain; no protocol or schema change, cache, leader election or added infrastructure is introduced.
3. Ordinary-use KV observation remains user-performed: zero redundant writes in steady state, no quota warnings, historical target under 50 writes/day for one development user, checkout and Batch unchanged. 50 daily users is a planning target (10 necessary writes/user/day with 50% headroom), not measured capacity or a service promise. This is not authorization for a new live audit; no further work without demonstrated need.

PR #239 released Batch reliability and synchronization visibility. PR #245
released Companion 1.0.5 Dev with a fixed 1,400 ms delay, selected targets of
10, 25 or 50, and no ten-card segmentation or rest. Stable remains unpromoted.
R2 publishes Companion 1.0.6 Dev using the same safeguards and shared source.
Ordinary-use companion and native clipboard acceptance remain pending.

## Incremental architecture: A1–A4

Each milestone is independently releasable. Functional development may occur
between milestones; this is not a freeze until all four are complete.

- **A1 — Settings and modularization pattern:** Settings rendering and its
  preference/draft/disclosure controller are extracted. App retains domain
  commands, navigation, theme application and inventory/sync lifetime. See the
  [module contract](ARCHITECTURE.md#a1-feature-module-boundary). Released in PR #247.
- **A2 — Cards / Inventory:** Cards rendering is extracted behind read-only views
  and existing command callbacks. No exclusively owned mutable state was present;
  shared preferences, selection, totals and inventory authority keep their owners.
  See the [contract and module map](ARCHITECTURE.md#a2-cards--inventory-feature-boundary).
  Implemented and independently reviewed in
  [PR #248](https://github.com/dotsthewarlock/Walmart-GC/pull/248), which records
  regression, CI and release verification evidence. A2 is released on main `ac0759b`.
- **A3 — Checkout:** rendering, balance/notes drafts, reveal/copy feedback and
  passive wake-lock lifecycle are extracted. Shared selection, contextual return,
  inventory context and durable commands retain their owners. See the
  [module contract](ARCHITECTURE.md#a3-checkout-feature-boundary). Released in PR #249.
- **A4 — Application shell and Balance Check convergence:** deferred indefinitely. Installation and offline-shell reliability are a separate, focused milestone and do not authorize A4 convergence.

Preserve local-first integrity, protocol/schema, Worker, companion and transfer
contracts at every milestone. No speculative store, new dependencies, mechanical
file reorganization or navigation redesign is included.

## Product priorities and deferred work

These preserve product decisions from the historical sources; they do not
authorize implementation in the current corrective release. Version labels are
planning labels, not dependencies or a requirement to finish architecture first.

| Priority / label | Scope and disposition |
| --- | --- |
| Released V0.1–V0.4 foundation | Card/CSV schema, Manual/Batch verification, protected V0.3 sync, resilient checks and precise UTC verification with date-only compatibility. Installation/offline shell shipped in PR #250; R1 is accepted and R2 is released with the current correction. |
| P0 | Ordinary-use acceptance and demonstrated consequential defects; preserve R1 recovery, pending work and uncertain-write fences. |
| P1 — unified Wallet UX | P1.1 shared shell is released; P1.2 contextual single-card Manual verification is authorized above. Checkout Undo and single-card Companion remain deferred; see [M3 decisions](M3_DESIGN_DECISIONS.md#deferred-product-interactions). |
| P2 / V0.5 — online use | Spending, partial redemption and refund reconciliation through existing pendingReconciliation plus merchant verification; no accounting subsystem. |
| P3 / V0.6 — acquisition and management | Manual add, bulk paste/import, duplicate handling and card lifecycle; explicit camera scanning only when useful, with manual fallback. |
| Later / V0.7+ — merchants | The next real merchant vertical slice when demand exists, retaining currency, identity and barcode differences; no speculative plugin framework. |

Checkout Undo is planned as a snackbar after a durable Mark Used/Active or Update
Balance, backed by at most five session-only eligible actions in sequential LIFO
order (a sixth evicts the oldest). Undo creates a corrective operation restoring
only the relevant fields; unrelated edits, verification and uncertainty survive.
Stale context or intervening activity fences it. No Batch/CSV/notes undo, generic
event history, persisted/synced undo stack or cross-account inheritance. Dismissal
and the next successful action govern the snackbar; totals and selection remain
consistent. These are deferred requirements, not R2 implementation scope.

The old Companion duplicate-helper / “Loading Dev” failure class is covered by
C3's synthetic launch/ownership/late-initialization regressions; exact native
loading behavior remains separate. The cosmetic Queue-to-Cards rename is deferred.
Schema vNext and
optional native wrappers remain possibilities without implementation authorization.
Existing merchant-aware card/CSV contracts remain authoritative.

## Unapproved expansion

No central card database, generalized event sourcing, public account platform,
merchant automation, helper rewrite, new OAuth scopes or runtime dependencies.
No speculative abstractions, navigation redesign or unrelated features.

[Historical explicit-sync/phase requirements](archive/pre-v0.3-sync-governance.md)
are superseded by the consolidated V0.3 authorization and are not active gates.

Post-A3 architectural audits by Codex and GPT independently found no material architectural blocker. GPT confirmed main `0985eca`, A3 CI and deployment, and the source boundaries. Dedicated A4 is deferred indefinitely; refine the broad Balance Check session/command interface, App projections and CSV ownership alongside relevant functional work.
