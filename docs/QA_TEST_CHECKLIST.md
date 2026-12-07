# GC Wallet integrated acceptance

Use this one cycle for the V0.3 product. No live credentials or merchant/Sheet
requests are needed for synthetic tests. Native IndexedDB and page-restart checks
already passed for the V0.3A.1 foundation; do not repeatedly rerun that old harness.

## Standalone Checkout Assist release lane (Q1–Q10)

The `validate / build-and-check` check and pull-request/main-push triggers retain
their identities. Classify the exact checked-out revision against the event
base with the already-reviewed base revision classifier. Quick is restricted to
added or modified ordinary non-executable files in the explicit Checkout Assist
allowlist; empty, missing, nonancestor, mixed, deleted, renamed, type-changed,
unknown or untrusted-source diffs select full. Changes to classifiers, test
contracts, workflows, dependencies and shared runtime always use full validation.

Quick runs Node syntax, eligibility/parser fixtures, all standalone CJS tests,
the maintained checkout safety contract, committed whitespace and conflict
checks without npm install, browser provisioning or unrelated builds. Mixed
changes with the standalone script present also run these tests. A focused
independent exact-candidate review remains mandatory. Native submission,
acknowledgement, privacy and credential-sensitive changes require affected
acceptance; synthetic tests do not establish merchant acceptance.

Deliver a commit-pinned installation URL after lightweight validation, clearly
labelled candidate until approved publication. Record exact candidate, baseline,
scope classification, test evidence, review, native acceptance disposition,
publication authority and rollback in the existing PR. Reuse only applicable
evidence. Promote using non-force expected-head protection and verify the raw
production script identity. A rollback is a new guarded revision restoring the
reviewed previous script, or removing the new script if no prior main artifact
exists; it does not undo merchant actions. No automatic retry or transaction.

Pages publication uses the same trusted-base classifier; quick changes skip
Wallet and Companion rebuild/deployment. Manual dispatch and unknown scope use
the existing full path. The Worker is not deployed by this lane. Bootstrap
without a previously reviewed classifier defaults to full validation and full
Pages publication. Do not activate altered validation/deployment semantics until
actual required checks, branch/ruleset enforcement and release authority are
verified; no required check is bypassed. Roll back governance by restoring
the prior workflow and classifier/test blobs under the same release controls.

## Automated cycle

F1 failure acceptance: shared extension/bookmarklet inert fixtures use ordinary
form input and result-dialog controls for valid–rejected–valid and repeated
identical rejection recovery, never test-only DOM removal. Retain exact selected
Skip, pre/post-submission Cancel, Pause/deliberate resume, hidden/stale response,
failed save, positive and zero coverage. Unavailable fill retains the selected
row for explicit manual fallback; opening fallback stops capture/progression.
Manual save must acknowledge persistence, and a late submitted response cannot
overwrite it or authorize another capture. Native form clearing, rejection and
interruption acceptance remains mandatory before F2. Required CI owns unaffected
coverage; exact-candidate read-only review and synchronized Wallet/Dev publication,
hosted verification and explicit writer return close only technical delivery.

H1.1 adds exact fixed source reasons (missing form/field, field unavailable,
existing dialog, unresolved submission, credential mismatch, denial, messaging,
persistence and workflow decisions), existing meaningful-event boundaries, repeated
poll-state aggregation, saturation beyond 256 events, first-failure chronology,
16-group failure-summary overflow, 65,535 counter saturation and the 65,536-byte
pretty-printed UTF-8 ceiling. Unknown causes remain unknown. Test collection/export
canaries and nested allowlists, diagnostic failures preserving sync/async actions,
offline and unavailable runtimes, clipboard fallback and zero export side effects.
Reuse synthetic response/lifecycle/transport regressions; no live inputs. Exact
candidate independent read-only review, required CI, Wallet/Dev 1.0.12 publication,
hosted bytes/digests and clean-main writer handback are release prerequisites.

H1 failure acceptance: seed synthetic private canaries in action inputs/errors,
storage and flags, then verify their absence from collected and exported reports.
Reject unknown fields, nested objects, invalid enums/types and oversized nested
event payloads; ring snapshots cannot mutate retained evidence. Clear/fence late
events on Wallet identity transition. Check offline/absent Companion export,
native clipboard denial and download fallback, failed inert merchant-form fill,
strict release labels, explicit unavailable other runtimes, unchanged saved
inventory/history and no additional requests, checks or storage writes during
export. Existing tests only: reports distinguish runtime evidence from already-run
synthetic summaries, never start a test. Exercise extension Queue reachability and
bookmarklet local export. Retain C3/C4 lifecycle and exact-ref/atomic integration
regressions; required CI owns unaffected suites. Independent exact-candidate review,
Wallet/matching Dev publication, source revision/artifact hashes, shell digests and
explicit clean-main handback remain release gates. Native clipboard/device and
merchant DOM acceptance is separate; no live private inputs or Stable promotion.

C4 failure acceptance: reproduce prepared Send becoming disabled after unavailable
initiation before implementation; explain its unconfirmed reservation and explicit
End/TSV recovery while preserving refs. Run the actual Wallet controller/view and
packaged extension on intercepted inert origins through prepare/send/receive,
explicit start, exact return, preview and atomic Apply. Mix existing linked queue
and history; unrelated refs must never join the received request. Failed staged
import must retain the original queue/history and release only its reservation.
Fence delayed receive/return after reset/context changes and stale cancellation
against a newer session. Reuse broker restart/expiry/document/replay regressions,
controller account/generation/transaction-abort coverage and C3 cancellation,
pause/end-batch/reset/close/reopen safeguards. Saved requests and noncredential
history support explicit TSV fallback; no automatic retry or merchant action.
Required CI owns unaffected integrated PWA/Worker checks. Independent review must
name the exact candidate. Verify hosted Wallet shell and synchronized Dev version,
revision and both artifact hashes. C5/native acceptance and Stable are excluded.
Explicit Companion End must retain its queue/history and permit replacement
receive with the same saved refs; closing/reopening must retain the same frame
and transfer. A different-document stale cancellation/read must not retire a
newer reservation, and malformed replacement input must not clear existing work.

C3 failure acceptance: reuse C1/C2 fixtures and exact safeguards, including native
rejection text ending “Please try again.” Both generated distributions must retain
pending rows/results on Cancel; Pause retains selection without capture; End batch
turns progression off. Clear queue and Reset session require confirmation and do
not clear saved results. Security stop immediately pauses/conceals, then confirms
credential disposal; cancelling that prompt retains the queue. Reset
does not clear document-level uncertainty. Late submitted responses never save or
restart work. No automatic next fill after a single-card observation.
Exercise launcher success/error/timeout/cancel/retry and delayed initialization,
matching readiness tokens, owned reopen and foreign/legacy helper preservation;
Stable remains unavailable. Verify passive expanded default without focus theft,
remembered minimized/closed/position across reload, explicit toolbar reopen with
same-frame queue continuity, navigation credential disposal, no merchant action,
canonical packaged icons/titlebar, light/dark responsive controls. Required CI
retains transport/isolation, persistence and C1/C2 coverage. Hosted Dev version,
revision and artifact hashes must match staging. Reinstall the launcher bookmark
for its new lifecycle; reload the unpacked extension. Exact native DOM and device
acceptance remain separate. This historical C3 assignment did not authorize C4/C5.

C2 failure acceptance: inert synthetic fixtures reproduce form-local explicit
card/PIN rejection promptly before timeout, in shared generated extension and
bookmarklet flows. Assert no next submission or rejected monetary observation,
retained exact selected row, prior results and remaining queue, explicit exact-row
Skip and explicit remaining Start. Exercise non-first selection, authorized batch,
preexisting signals (including hidden messages/results revealed after submit),
unowned native submissions, opacity-hidden/unrelated/ambiguous errors, changed credentials,
conflicting dialogs, cancellation/late response, positive/zero balances, timeout,
challenge/denial and failed persistence. A cancelled/uncertain submitted attempt
must refuse new capture until document reload. Preserve C1 popup and transport
regressions; no unintended external network. Native merchant DOM/device acceptance
remains separate. C3 authorization is defined above; C4/C5 remain unauthorized.

C1 popup failure acceptance (before implementation): exercise the packaged
extension through Chrome's action popup, rather than only opening its HTML in a
normal tab. Verify initial width, no horizontal overflow, readable text and
reachable primary controls, collapsed/expanded diagnostics, constrained viewport
and light/dark appearance. Check context-sensitive overlay resume, checker and
Wallet launch, separate-review fallback and explicit navigation failure feedback.
Reuse existing synthetic transport coverage for queue/results continuity and
extension-origin isolation. Route merchant/Wallet origins to inert fixtures and
assert no unintended form submission or live request. Required integrated CI
retains the unchanged engine/protocol coverage. Before closure, verify the hosted
Dev ZIP and bookmarklet hashes, version and source revision against the reviewed
build. Native ChromeOS acceptance remains user-performed if unavailable; C2/C3/C4
are outside C1 authorization.

P3.1 failure acceptance: validate first/subsequent manual additions and offline
reload; reject malformed identities, non-four-digit PINs, samples, inexact/negative
amounts, existing/conflicting identities, tombstones and quarantine without writes.
Preserve leading-zero PINs; recorded zero is active and has no verification history
or zero proof. Repeated submits own one transaction, concurrent same-identity adds
save once, abort retains the draft and permits retry, and late completion after
context/generation change cannot affect a new form, feedback or focus. Durable
success returns to Cards and restores Add card focus without disturbing selection,
sorting, filters, Manual/Batch drafts or recovery. Check populated, empty and fully
filtered entry, mobile 412 × 923, keyboard trapping/Escape and accessible labels.
Existing protected sync confirms offline additions on reconnect and conservatively
reconciles concurrent remote additions; no protocol extension or merchant calls.
Focused acquisition tests reuse synthetic IndexedDB, coordinator and browser
fixtures. Inspect affected timing assumptions; required integrated CI retains CSV,
Checkout, verification, recovery and offline shell continuity. Technical release,
Master architectural acceptance and native user acceptance remain separate.

P1.2 lifecycle acceptance (scope established by the Master assignment):

- Selected Checkout identity resolves exactly once against saved context/generation
  and version; changed/unchanged/zero observations use the existing Manual command.
  Positive recovery retains used status. Cancellation performs no inventory mutation.
- Aborted transactions retain the task/draft for retry and never return early;
  durable success returns by identity. Reordered origins resolve correctly;
  removed, filtered, credential-blocked or changed-context origins fall back to Cards.
- Preserve valid general Manual progress/drafts and Batch packet/preview/correlation.
  Context/credential changes fence tasks and copies; local persistence works offline.
- Reproduce P0.2 retry-time inheritance after Batch advances Manual and delayed
  clipboard denial after an unnotified saved context/credential change. Bind times
  to workflow/card/version, retain same-observation retry time, suppress obsolete
  fallback/feedback, and do not claim native writes can be revoked.
- Reuse existing synthetic wallet/IndexedDB/remote fixtures. Verify mobile layout,
  keyboard labels and return focus at 412 × 923. Native acceptance remains separate.

`src/lib/verificationWorkflow.test.mjs` reproduces both residual failures against
the released P0.2 controller, then exercises task isolation, abort/retry, retained
session/Companion cancellation and saved origin fences. `tests/browser/p12.spec.mjs`
uses the existing wallet fixture for observations/offline persistence, cancellation,
general Manual/Batch continuity, identity return, stale/superseded launch ownership,
used recovery, mobile focus and
delayed clipboard fallback after unnotified credential/generation changes.
Required integrated CI owns unaffected monetary/protocol/Worker/shell coverage.
Exact candidate review, validation and release results belong in the milestone PR.

P0.2 lifecycle failure acceptance (before implementation):

- Changed compartment/generation clears credential-bearing selection, Manual
  drafts/progress, Batch packet/preview/transfer and feedback before paint.
  Changed credentials or credential ambiguity invalidate affected working state.
- Held selection, Manual save, Batch preview/apply, clipboard and transport
  success/failure cannot alter a newer workflow or release its busy ownership.
  Already committed inventory operations remain durable; rejected/aborted work
  retains valid drafts, preview and recovery evidence without progress.
- Navigation/unmount and mode changes in the same context retain working state;
  command execution belongs to the App-lifetime controller, not the view.
  Explicit reselection/flagged entry replaces the workflow. Persisted generation
  fences include away/back before notification, with no cross-account inheritance.
- Reuse synthetic wallet/transaction/Companion fixtures. Focus regressions on
  stale completion, credential changes, pre-paint fencing, continuity and abort;
  required integrated CI owns unchanged P2.0 monetary/protocol/offline coverage.

P0.2 baseline reproduction: held Manual and Batch preparation completion followed
by a cross-tab compartment switch left the new context's controls busy. Retained
as `tests/browser/p02.spec.mjs`; added old completion/new busy owner, frame-visible
privacy fencing, same-context unmounted copy, delayed abort, fallback focus and
late denied-copy coverage. `src/lib/verificationWorkflow.test.mjs` executes commands
without React and covers delayed selection/Manual/Batch/transport success/failure,
persisted away/back fencing, credential edits, owned read errors and abort/retry.
These are synthetic checks, not native/private-account acceptance. Exact final
review, CI, publication and hosted evidence belong in the P0.2 PR.


P2.0 failure acceptance (defined before implementation):

- Recorded/estimated zero after a prior positive check is unconfirmed. Only an
  accepted applicable zero observation creates revision-bound protected evidence;
  notes and used-state edits preserve it, monetary/credential changes, uncertainty,
  recovery and affected maintenance invalidate it. Missing/invalid proof degrades
  to unconfirmed. Encoding/compaction, older writers, stale clients, replay and
  rollback cannot manufacture confirmation. CSV backup carries history, not proof.
- Pending zero observations survive transaction completion, reload and compatible
  acknowledgment of earlier work. Abort preserves cards, evidence, outbox and
  drafts; interrupted/replayed operations do not advance twice. Account isolation,
  offline Manual/Batch work and R1/R2/P0.1 fences remain intact.
- Shared selection exposes reconciliation, 120-day refund watch, final checks due
  at day 120 (30-day priority grace, with missed checks still eligible afterwards),
  and explicit bounded historical recovery. Valid dateUsed only; no invented date
  or final completion. Freshness defaults to 60 days with 30/60/90 choices.
  Lifecycle/historical queues default to 20 and never exceed 50, including large
  histories. Uncertainty bypasses age/freshness while retaining credential fences.
- Positive recovery saves through existing verification commands without a refund
  cap or invented transaction. Used remains independent until explicit Mark Active.
  Changing selection preferences requires explicit reselection and retains working
  drafts/progress. No automatic merchant calls; hosted checks use synthetic data.

Worker/frontend ordering and compatible rollback must be established before
release. Independent candidate review and required integrated CI precede merge;
technical closure is separate from native acceptance.

P0.1 lifecycle correction acceptance (before implementation validation):

- Changing compartment or persistent context generation, including away and back,
  clears Checkout notes/balance/amount-used/error drafts, captured editor targets,
  credential reveal and copy feedback before the new context paints. A different
  selected card also resets this state; ordinary same-context destination changes
  preserve drafts and explicit reveal.
- Held save success/failure cannot close or alter a newer editor after context,
  card, cancel or reopen changes. Clipboard completion and feedback timers affect
  only their originating scope and latest copy action. Durable saves still wait
  for transaction completion and reject stale context/revisions.
- Balance Check Exit restores the exact originating Checkout card only within
  its original compartment/generation and current eligible collection, without
  credential ambiguity. Missing, filtered or changed-context origins return to
  Cards with heading focus and no substitute barcode. Reordering alone preserves
  identity. Existing R2 session, offline commands and navigation remain intact.

Convert the retained P0.1 investigation probes into durable synthetic regressions;
do not repeat the five-scenario investigation or add independent scroll redesign.
Required integrated CI retains unchanged protocol/Worker/Companion coverage.

P1.1 lifecycle failure acceptance (defined before implementation):

- Cards, Checkout and Balance Check share one accessible M3 shell, merchant total,
  privacy-safe sync status and Settings entry at 412 × 923 and desktop. Navigation
  and contextual return retain selection, filters, per-destination scroll, Settings
  and Checkout drafts, Manual progress and Companion result drafts/preview.
- Verification preparation/save/apply holds all shell exits and mode/selection
  controls until transaction completion. An aborted command reports failure,
  retains its draft/preview, advances no progress and remains retryable. Navigation
  never implies save, merchant execution or application of an observation.
- Settings returns to its calling destination; ordinary Balance Check entry resumes
  its session. Explicit flagged entry starts a fresh Manual queue from current
  flags and returns to Settings. Keyboard return restores the invoking control
  or an accessible destination heading when that control no longer exists.
- Account/context changes retain the existing generation and revision fences;
  stale verification/editor work cannot write into another compartment. Offline
  navigation and local commands remain available. Checkout wake locks release
  when inactive, including late grants. No credentials enter navigation storage.

Reuse affected Cards/Checkout/Settings, R2 preparation/atomic-abort/flagged-entry
and stale-context fixtures. Required integrated CI owns unchanged R1, protocol,
Worker, Companion transport and offline-shell coverage; native user acceptance
remains distinct from synthetic technical closure.

R2 focused coverage includes shared Manual/Companion filters, ordering and quantity,
draft/progress survival across mode/contextual navigation, offline preparation and
reconnect, read-only direct preview, injected atomic application failure and retry,
partial results/replay and interrupted transport with saved TSV fallback.
`companionTransport.test.mjs` tests strict origin/frame/document/type/version/session
validation, foreign/expired transfers, unknown refs, conflicting replay and atomic
partial-packet rejection. The native packaged MV3 browser scenario intercepts both
production origins with inert synthetic pages, verifies actual Chrome sender
context, explicit foreground start, observation return and reloaded-document fencing.
It does not contact merchant services. Build shared artifacts before this browser
scenario with `python3 companion/build.py`; CI performs that step. Existing R1
integrity and offline-shell regressions remain in the required integrated cycle.

Corrective R2 acceptance reuses these fixtures: Manual filter/quantity/reselection
and save must work while damaged Batch bytes remain quarantined intact and Batch
remains explicitly blocked. Settings flagged entry must return from Companion to
a fresh Manual queue on every invocation, including consecutive flagged visits;
eligible used/provisional-zero cards remain selectable and used state is preserved.
Manual selection creates no Batch ledger. Preparing the same queue retains drafts,
order and progress, excludes completed cards, and rejects stale context/revisions.
Reload restores export of the original pending selected refs; copying must neither
append requests nor generate fresh refs. A new Manual queue still requires preparation.
Hold transaction-completion notification deterministically: Manual amount/save/
confirm/skip, mode and selection controls stay disabled until preparation completes.
The reviewed asynchronous-control correction remains a regression requirement.

Define failure acceptance before implementation, run affected local scenarios,
and leave unaffected suites to integrated CI. Reuse existing transport-security,
replay, partial-result, interrupted-transfer, atomic-abort, offline/reconnect and
R1 integrity coverage; do not repeat accepted live checks or broad audits.

```sh
npm ci
npm test
npm run test:worker
npx playwright install chromium
npm run test:browser
npm run build
git diff --check
```

Playwright is development-only (three packages plus its optional platform helper;
no runtime dependency changes). Linux requires Chromium's system test libraries;
CI uses `playwright install --with-deps chromium`. In a restricted development
container, equivalent libraries may be extracted temporarily and supplied through
LD_LIBRARY_PATH; this does not change the product or deployment. No normal app
flow depends on Playwright or any test fixture.

`test:worker` uses development-only Miniflare/workerd, the production Worker module
graph and SQLite-backed coordinator storage. Local-runtime scenarios cover
protocol/account fencing, concurrent writes across external awaits and actual
runtime restart after uncertain dispatch and the fail-closed activation pause.
Frontend-generated control requests also traverse authenticated Worker HTTP routes:
setup creation/ensure, pause/resume, durable rejection/replay, historical UUID
controls and commits, saved pre-dispatch controls, and restart/late-write recovery
without redispatch. Invalid timestamp/UUID/action combinations are rejected, while
targetless saved setup remains fenced for operator recovery.
All Google responses are synthetic;
unmatched outbound network connections are denied. This is stronger than an
in-memory storage fake, but does not validate production bindings or live Google.
See the [activation/recovery plan](V0.3_RELEASE_READINESS.md) for advisory disposition
and the remaining external checks.

The browser suite starts normal Vite on local 5178, blocks external traffic and
mocks every API/auth route. It uses synthetic cards ending 0042 (100.00) and 0084
(50.00), synthetic principal/Sheet IDs and the real coordinator/reconciliation
modules. There is no second temporary launcher. Original sources remain the app
under test. Font requests are blocked and use local fallbacks. Browser contexts
provide device isolation; tabs in one context share IndexedDB and notifications.

For the A2 Cards boundary, the focused browser regression covers fully filtered
reset, sorting, visible-balance totals, used labels, keyboard selection, selection
and review-focus survival across navigation, reload and the empty-state CSV file
chooser. It captures 412 × 923 and desktop views. The Settings regression covers
shared preference/draft lifetime; unaffected protocol/Worker suites run in required
CI. The shared hidden CSV input stays mounted in App for both feature views.

For A3, focused Checkout coverage exercises passive barcode rendering, mobile
reveal and desktop CODE/PIN copy, previous/next selection and editor reset,
notes draft survival through Settings, balance amount-used arithmetic/Escape,
contextual return and late/active wake-lock release. It captures mobile and desktop
Checkout views. Reuse the integrated durable-edit/transaction-abort and stale-tab
editor scenarios plus Settings lifetime regression; unaffected suites run in CI.

The integrated scenarios cover migration/startup/reload; balance/notes/used saves;
manual verification and precise timestamp persistence; Batch v1 create/preview/partial
apply/exact replay; independent devices and stale/obsolete tabs; offline inventory
selection and CSV/recovery warnings; injected transaction abort with unchanged
committed state; 412 × 923 and desktop navigation; protected explicit controls,
setup and shared maintenance. Node tests cover uncertain/late writes, restart,
marker/content mismatch, account isolation, bounded receipts/old retries,
reconciliation/tombstones, legacy CSV and every recognized Sheet header mapping.
Focused readiness regressions also retain competing nonmonetary edits across
ACK rebasing and persist missing-row recovery intent across subsequent ACKs.

Old regression assertions that required dormant pendingReconciliation=true to be
rejected, uncoordinated whole-inventory writes, or unrelated-change Batch
invalidation are superseded. The schema compiler and contracts remain directly
covered by the coordinated Google adapter fixtures, not by a legacy write bypass.

## Minimal independent review cycle

The R1 completion fixture in `tests/recoveryFixture.mjs` models 621 existing cards
and 285 persisted entries: 65 dateAdded, 65 dateUpdated, 72 missing-remote,
63 repeated balance and 20 verification disagreements, with no pending operations.
`recordReconciliation.test.mjs` checks automatic repair, atomic abort/restart,
unchanged baselines/pending identities/migration bytes, flagged used/zero selection,
local Manual/Batch retirement, deletion/credential/merchant quarantine, mixed
Batch reference isolation after evidence-only quarantine, lost repair
acknowledgements and repeat no-op sync. The Worker runtime fixture exercises the
actual frontend engine through authenticated synthetic Worker HTTP, including
fresh unchanged used-card verification; the browser fixture checks the concise
summary and dedicated Manual/Batch scope. No real account or private inventory is
accessed. Broad architecture audits remain accepted and are not repeated.

Completion measurements: 285 persisted entries become 72 flagged cards with zero
individual decisions; 41 consolidated advanced details retain distinct monetary
and verification alternatives. Logical evidence falls from 99,253 to 18,572 bytes
(17,243 bytes including the encoded metadata object). One repair write, five
snapshot reads across pull/commit/repeated pull, zero writes on repeated sync.
Existing R1 621-card/16-cycle, partition capacity, uncertain dispatch, maintenance,
credential, replay and Batch retention tests remain required. These figures are
synthetic evidence, not a claim of completed private inventory acceptance.

R1 reuses the existing fixtures and adds focused recovery/capacity cases in
`src/lib/r1Recovery.test.mjs`. Acceptance covers 621 cards and 80 duplicate pairs,
row-order-independent repair, preserved credential alternatives, mixed unbound
recovery and original pending identities, uncertainty-first verification including
provisional zero, applicable fresh clearance and later-conflict fencing. Sixteen
full-inventory verification cycles retain monetary revisions without retaining
resolved conflict history. Exact rejected-control proofs, 140 rejected controls,
cutoff fencing after eviction/restart, retained success before rejection cutoffs,
genuine verification under stale-baseline notes drift, distinct conflict identities
across compaction, newest legacy dates, stale baselines, simultaneous edits, lost
responses and late writes retain their existing protocol tests.

The real workerd/SQLite HTTP fixture pauses 621 precisely verified cards, restarts
the runtime and restores an edited genuine timestamp with uncertainty confined to
that card. Temporary originals live only in protected private Sheet evidence;
resume removes them. Adapter tests cover multi-part encoding, legacy evidence,
unrelated `_META`, duplicate repair, occupied headers and atomic write confirmation.
Notes-only maintenance preserves unaffected Batch requests and applicable older
observations. Existing Batch partial-apply, exact replay, account and offline tests
remain acceptance evidence. The mobile R1 scenario verifies credential disclosure,
affected-card checkout blocking, explicit resolution and successful unrelated edits
and manual review after injected Batch damage. Production private inventory is
never test input.

Synthetic capacity baseline and R1 measurements (UTF-8 bytes):

| Workload | Before | R1 |
| --- | ---: | ---: |
| 621 ordinary monetary revision entries | 51,570 in one cell; rejected | 31,129 encoded, one 38,000-byte-bounded part plus manifest |
| After 16 complete verification cycles | Ordinary history already exceeded the old limit | 31,750 encoded; only counter digit growth, zero retained resolved alternatives |
| 621 precise maintenance records | 83,215-byte DO proof; rejected at 64,000 | 722-byte DO metadata; 211,241 bytes of temporary private evidence across bounded cells |
| 80 duplicate pairs plus same-ID replay | Ordinary read rejected duplicates | One repair write; five snapshot reads total (pull + three commit reads + replay), zero replay writes |

The 128-part final evidence bound preserves all unresolved alternatives and
tombstones; it does not silently truncate to fit. Pending Batch work is retained;
completed references are bounded to 128 and receipts follow retained ledgers.
Unknown-baseline external edits and damaged managed metadata still require
explicit recovery. These are synthetic capacity measurements, not production
inventory inspection, cost projections or private recovery acceptance.

After automated tests, review the same synthetic browser scenario in headed mode:

```sh
npm run test:browser -- --headed --workers=1
```

Use `--debug` to pause for inspection. Verify Cards → Checkout → Settings, the
passive barcode/credential controls, keyboard focus/scroll and legibility at
412 × 923 and desktop. Confirm warnings do not impose a monetary hold, and that
full account/Sheet details remain confined to Settings. Do not open real merchant
or Sheet pages from a synthetic run. No separate repeated phase acceptance gates.

## Infrastructure and release gates — not established by mocks

- Deployed Cloudflare module/DO class compatibility, storage transactions, namespace,
  binding and migration, service entitlement/cost and deployment route identity.
  The production config records operator-verified resources and retains an activation
  pause until controlled Google checks pass. Required binding: SHEET_COORDINATOR exported
  class SheetCoordinator, with an approved new_sqlite_classes migration. This is
  a review prerequisite, not authorization to provision it. Local workerd/SQLite
  validation does not establish deployed configuration or entitlement.
- Actual Drive about.user.permissionId visibility/stability and exact file owner
  permissionId checks using only drive.file. Test different accounts and a shared /
  nonowned Sheet before enabling production writes.
- Secret binding NAMES/presence, account/environment placement and session signing
  continuity; never read/print secret values. KV session/OAuth state bindings and
  existing compatibility-date drift need environment review before deployment.
- Controlled direct-edit maintenance across sessions, backup/restore procedures,
  and deliberate ambiguous-outcome operator recovery. A missing marker does not
  authorize resending a timed-out write.
- Cross-browser/mobile/device and real scanner usability, browser storage eviction,
  genuine merchant verification and accepted bookmarklet transfer compatibility.
  Existing unrelated manual acceptance stays valid; run one focused release cycle.

No merge, provisioning or deployment follows automatically from passing tests.
Rollback must keep protocol fencing, IndexedDB/outbox and recovery evidence
readable; use a compatible read-only recovery client rather than an older writable
frontend/Worker. [Architecture](ARCHITECTURE.md) is the protocol authority.
Use the ordered [activation and recovery plan](V0.3_RELEASE_READINESS.md) for rollout;
the external items above are not repeated development phase gates.

## Installation and offline shell

Run `npm run build` then `npm run test:shell` against the built shell and the local release fixture. Verify manifest and icons, complete shell installation, offline reload, and that private routes are absent from Cache Storage. The integrated synthetic cycle remains responsible for local edits, pending operations and reconnect. The serial shell regression exercises an existing controlled tab, rejected mixed and incomplete installs, matching cache repair, unavailable matching assets, OAuth return queries, changed release bytes, offline activation, durable pending/in-flight work and eligible reconnect against synthetic services. Installation and offline launch depend on browser support and a successful initial online visit.

The fixture transforms root HTML like the production CDN. Installation and root repair must use matching canonical `/index.html` bytes; transformed or mixed bytes must never enter the shell. Hosted verification includes a fresh empty browser, successful service-worker readiness and offline reload, alongside public asset digest checks.
