# GC Wallet agent operating rules

Read [Active Context](docs/ACTIVE_CONTEXT.md) first. GitHub is the sole durable
project authority. Adopt the living [Labs Standard](https://github.com/dotsthewarlock/labs-library/blob/main/workflow/STANDARD.md)
and [GPT guidance](https://github.com/dotsthewarlock/labs-library/blob/main/workflow/GPT-INSTRUCTIONS.md)
for intent, authorization, execution, hosted validation, evidence reuse, M3,
Quick Deploy, checkpoints and communication. Receiving-project contracts and
stricter release gates below prevail; no upstream modification authority.

## Project authorities and ownership

- [Architecture](docs/ARCHITECTURE.md): domain contracts and stream responsibilities.
- [M3 decisions](docs/M3_DESIGN_DECISIONS.md): product UI and privacy intent.
- [Roadmap](docs/ROADMAP.md): product direction and deferred scope.
- [QA](docs/QA_TEST_CHECKLIST.md): engineering and operational acceptance.
- [Deployment](docs/DEPLOYMENT_GUIDE.md): release and recovery.

Master Architecture owns direction and cross-stream decisions. Wallet, Companion
and Checkout Assist have independent scope and acceptance. One named writer per
affected branch/checkout; confirm actual baseline, retained work and competing
reservations before writes. Keep the current reservation in Active Context or the
unmerged milestone PR, not both. Explicit writer return/transfer; independent
reviewers are read-only. No mandatory chat handoffs for ordinary continuation.
Historical assignments are not authority. Actual receipt and acceptance must not
be inferred.

## Safety and release boundaries

- Preserve card credentials, original migration bytes, pending work and conflict
  evidence. No absence-as-deletion, unsafe whole-array replacement, balance LWW,
  cross-account inheritance, KV locks or silent fallback around protocol fencing.
- IndexedDB is the sole writable local inventory authority. Success follows
  transaction completion. Legacy storage is migration/recovery input only.
- Worker-owned OAuth, drive.file only, same-origin requests, private owned Sheets.
  Never read/print secrets or introduce browser Google credentials.
- Use synthetic fixtures only. Do not put real card records, credentials or tokens
  into AI context, logs, tests, Git or developer-owned stores.
- Durable Object storage holds noncredential coordination metadata, not cards.
  An uncertain external write stays fenced until positive commit/content proof.
- No live OAuth/Sheet/merchant calls, provisioning, paid activation, deployment,
  protected-branch push or merge unless separately explicitly authorized.
- Feature commits, pushes, PR updates and release actions require task authorization.
  Obtain independent review before production release; a user's explicit release
  authorization governs merge and deployment without a repeated routine approval.

## Project validation and release exceptions

Engineering acceptance is hosted-only with trusted synthetic fixtures; hosted
runner loopback is permitted. No owner-local QA or assistant-local substitute.
Retain existing mandatory integrated PR CI unchanged until separately authorized
G1 validation demonstrates equivalent coverage. Current CI uses version-tagged
actions and default checkout credentials; reviewed exact action pins,
nonpersistent credentials, bounded preflight/provisioning and browser identity
are G1 improvements, not claims about the current workflow. Preserve full-browser
extension requirements, dependency identities and container HOLD. Development-only
dependencies require authorization and lockfile review; no new runtime dependencies
without explicit approval.

[Ruleset 17518898](https://github.com/dotsthewarlock/Walmart-GC/rules/17518898)
protects main. Preserve actual enforcement, independent exact-candidate review,
mandatory CI, expected-head non-force PR integration and no bypass. Do not apply
the Labs Core/Library procedural-only exception. Verify effective enforcement
before publication; unresolved evidence belongs in the milestone checkpoint.
Quick Deploy is conditional on the canonical contract and local gates; financial,
credential, synchronization, transaction and uncertain-write changes require
controlled assessment. Scope-aware CI is not publication permission.

Verify exact delivered revision/artifacts and compatible rollback. No unaffected
Worker redeployment or Stable promotion. Native operational acceptance is separate;
F1 native acceptance remains mandatory before F2. Preserve independent Checkout
Assist authority and all outstanding holds. See QA and Active Context.
