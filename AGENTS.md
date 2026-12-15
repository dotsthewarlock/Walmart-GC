# GC Wallet agent operating rules

Read [Active Context](docs/ACTIVE_CONTEXT.md) first. GitHub is the sole durable
project authority. Follow the current [Labs Standard](https://github.com/dotsthewarlock/labs-library/blob/main/workflow/STANDARD.md)
and [GPT guidance](https://github.com/dotsthewarlock/labs-library/blob/main/workflow/GPT-INSTRUCTIONS.md)
at initialization and material boundaries; reuse relevant guidance within a
milestone. Receiving-project contracts and stricter release rules prevail.
Labs Core, Library and shared canonical resources are read-only without separate
express scope-specific authority. Do not infer upstream permission from app work.

## Authorities and ownership

- [Architecture](docs/ARCHITECTURE.md): data, persistence, API, account binding,
  synchronization, schema and recovery contracts; Master/subordinate boundaries.
- [M3 decisions](docs/M3_DESIGN_DECISIONS.md): navigation, privacy and visual intent.
- [Roadmap](docs/ROADMAP.md): approved and deferred work.
- [QA](docs/QA_TEST_CHECKLIST.md): engineering acceptance and release prerequisites.
- [Deployment](docs/DEPLOYMENT_GUIDE.md): delivery and recovery.

Master Architecture owns direction, roadmap, cross-stream decisions and independent
assessment. Wallet, Companion and Checkout Assist retain their own scope and
acceptance; an assignment does not grant another stream's authority. One named
writer per affected checkout/branch; confirm actual baseline, retained work,
source access and competing reservations before writes. Independent reviewers
remain read-only. Keep one existing checkpoint (Active Context or the milestone
PR for an unmerged candidate); record exact scope, authority, candidate, evidence,
remaining gates and next action. Explicitly identify writer handback on closure
or transfer. A separate chat or dispatch handshake is needed only for actual
delegation, transfer or independent review. Copy, dispatch and receipt are distinct;
do not invent receipt, configuration or acceptance.

## Execution policy

EVAL/DISC, TRAJ, SPEC/PLAN and STAT are read-only. GO/IMP execute only explicitly
authorized scope; release needs explicit publication authority. Continue/resume
inherits the current reservation and limits; HOLD suspends execution, DONE
verifies closure, SEND prepares a handoff rather than dispatching it, RULE requires
specific governance authority. Selection or copying of an action is not consent.
Use the lowest adequate risk-proportional path. Quick Deploy is conditional on
canonical eligibility, receiving-project gates and explicit publication authority;
never use it to bypass financial, privacy, credential, transaction, uncertain-write,
native or binding release safeguards. Existing full validation remains in force
until a separately authorized and validated change.

Complete authorized milestones autonomously through implementation, focused hosted
validation, corrections, independent exact-candidate review, mandatory CI and,
only when authorized, protected PR integration, deployment verification and
closure. Reuse the same session and evidence where applicable. No routine
reapproval, repeated handoffs, blind retries, duplicate audits or unnecessary
provisioning. Before expensive work check prerequisites, scope and candidate
identity cheaply. Bound discretionary work; stop only affected execution for
missing authority, mandatory evidence or material risk. Keep unrelated work intact.
For external waits record one checkpoint link, terminal condition and resume action;
no assumed background execution.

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

## Verification and communication

Engineering validation is hosted-only: AI-owned approved hosted CI using trusted
synthetic fixtures, reviewed exact action/dependency identities, least privilege,
nonpersistent checkout credentials, bounded jobs and controlled network access.
No owner-local QA, assistant-local substitute, production data or new
infrastructure. Hosted runner loopback fixtures are permitted. Retain current
workflow and mandatory integrated CI until an authorized change demonstrates
equivalent required coverage. Reuse applicable exact evidence; retest affected
boundaries. Prefer compatible bounded browser provisioning with supported fallback
only after proof; preserve full-browser extension requirements and container HOLD.
Development-only dependencies require authorization and lockfile review; no new
runtime dependencies without explicit approval.

[Ruleset 17518898](https://github.com/dotsthewarlock/Walmart-GC/rules/17518898)
is active for main. Preserve actual protections, independent review, required CI,
expected-head non-force PR merge and no bypass. The separate branch-protection
read was denied (403); effective required-check enforcement remains unverified.
Do not equate local procedural requirements with verified GitHub enforcement or
apply the Labs Core/Library procedural-only exception here. No publication until
applicable enforcement and mandatory gates are established. Verify exact delivered
revision/artifacts and rollback; no unaffected Worker redeployment or Stable
promotion. Native operational acceptance remains separate and is not a substitute
for hosted engineering checks.

Report concise outcome, exact evidence, deviations, remaining gates and next
action; use current Labs adaptive continuation convention only when meaningful.
Keep financial and private evidence out of chat, Git and logs. Historical
assignments are evidence, not current execution authority. Durable decisions
belong in the authorities above, not a second registry.
