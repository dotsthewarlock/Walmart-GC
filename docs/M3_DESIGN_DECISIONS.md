# Material 3 Design Decisions

This document serves as the durable repository documentation for locked design decisions and the strict phased Material 3 overhaul. It is the primary design source of truth.

> [!IMPORTANT]
> **Production Parity Rule**: Current production visuals are **NOT** the source of truth if and when they conflict with the locked Material 3 design decisions outlined below. Existing production visual layout is implementation history, not design truth.

---

## Agent Behavior Rules

1. **Role Division**:
   - **GPT** acts as the visual/design reviewer and decision framer.
   - **Codex** implements and verifies authorized repository work. GPT retains architecture, roadmap and independent assessment. [Agent rules](../AGENTS.md) own execution policy.
2. **Design Source of Truth**:
   - Agents must use [M3_DESIGN_DECISIONS.md](M3_DESIGN_DECISIONS.md) and [M3_Core_Guidelines.md](reference/M3_Core_Guidelines.md) as the absolute source of truth for UI decisions.
   - Current production UI styles are not the source of truth when they conflict with locked M3 decisions.
3. **Behavioral Integrity**:
   - Preserve application behavior and data logic unless a task explicitly authorizes behavior changes.
4. **Architectural UI Refactoring**:
   - For visual UI work, replace flawed visual architecture when authorized instead of micro-patching symptoms.
   - If multiple adjacent visual issues share one root cause, use the relevant M3 component architecture rather than one-off padding/label fixes.

---

## M3 Reference Source

* **Guidelines Reference**: [M3_Core_Guidelines.md](reference/M3_Core_Guidelines.md) is the local Material 3 reference for agents.
* **Instruction**: Agents must read [M3_Core_Guidelines.md](reference/M3_Core_Guidelines.md) before conducting any M3-sensitive implementation.

## Design Authority and Terminology

Walmart-GC uses strict Material Design 3 as the visible UI authority. Current repo naming, class clusters, and component names are implementation evidence only and must not become design authority by inertia.

Future UI work should start from industry-standard M3 semantics, then map those decisions into project-owned React/Tailwind primitives. High-repeat primitives should standardize over time, including buttons, icon buttons, headers, surfaces/cards, containers, list rows, chips/status indicators, navigation, checkout controls, and text fields.

Standardization should cover variants, sizes and density, layout ownership, hover/focus/pressed/active/disabled states, touch targets, spacing, shape, hierarchy, and accessibility. Use stable semantic component APIs so future PWA, Android, and iOS portability can inherit the same structure without repeating raw Tailwind strings or repo-local terminology.

shadcn has been removed as a project component-system dependency and should not be reintroduced as a visual design-system layer. Any utility or accessibility primitive must be justified by active need and must not override strict M3 design authority.

---

## Design Governance & Scope

1. **Strategic Roadmap**: [ROADMAP.md](ROADMAP.md) owns approved, deferred and unapproved work.
2. **Current Development Scope**: [Active Context](ACTIVE_CONTEXT.md) and explicit user authorization govern current work. Passive inline checkout and the released A1–A3 boundaries remain accepted; A4 is deferred.
3. **Approved Tailwind Config Exception**:
   - `tailwind.config.js` may map the existing `m3` color family to CSS custom properties referencing strict semantic M3 tokens.
   - This exception does not authorize new dependencies, broad Tailwind config changes, package/build config changes, or design-system expansion.
4. **Reference and Visual Review Rules**:
   - Production `phase-12` may be used as a color-palette reference only, not layout/design authority.
   - All visual and color-only changes must be verified locally before completing a handoff.

---

### Locked M3 Decisions

### 1. Persistent Merchant Balance Strip
* **Branding and Placement**: Branding header text is strictly `Gift Card Manager`. A persistent merchant balance strip resides directly under the branding header.
* **Persistence and Content**: The balance strip persists across Cards, Checkout, Balance Check and Settings, showing the merchant name left (`Walmart`) and the shared total available balance right (e.g., `$123.45` formatted with tabular numbers). No visible helper/explainer text is shown.
* **Accessibility**: Preserve accessibility semantics/ARIA, e.g. screen-reader meaning like `Available Walmart balance: $123.45`.
* **Anti-Clutter Guardrail**: Remove the old top summary metric card. Avoid legacy dashboard jargon like `Total Wallet Assets`, `Card Counts`, `displayed / registered` denominator, or `Vault Inventory`.

### 2. Mobile Surface Model: Strict M3 Mobile-First
* **No Outer Panels**: Avoid large desktop-style white backgrounds/panels wrapping the page on mobile viewports. No large outer panel on mobile.
* **Surface Hierarchy**: Page background (slate-100 or default surface) acts as the base canvas. The metrics strip, toolbar controls, and individual card rows serve as the elevated surfaces.
* **Desktop Centering**: Maintain a readable centered layout with bounded maximum width (`max-w-[60rem]`) on desktop views.
* **Primary Viewport (412 x 923)**: Implementation is strictly mobile-first. The primary mobile QA viewport is browser CSS viewport **412 x 923**. Designs must be verified against this exact viewport before desktop polish is considered complete. Avoid desktop-first spacing, padding, or panels that squeeze or degrade this viewport. Screenshot QA at 412 x 923 overrides optimistic implementation claims.

### 3. Bottom Navigation and Header Visual Identity
* **M3 Navigation Bar**: Bottom nav active state uses a subtle border highlight (`border border-m3-primary/20`) over `m3-primary-container`. P1.1 destinations are flat, stable and thumb-accessible: **Cards** (index/ledger), **Checkout** (passive scanner panel) and **Balance Check** (existing Manual/Companion workflow). Mobile navigation respects the safe-area inset; desktop navigation stays bounded below the header. Settings uses the top-right 48px Header IconButton and returns to its calling destination.
* **Top Header Visual Identity**: Header carries the primary container fill (`bg-m3-primary-container` and `text-m3-on-primary-container`) with custom properties referencing a production-inspired Walmart blue seed (#0071dc) to restore color identity while satisfying strict M3 semantic color roles.
* **Product Identity**: Target user-facing product branding is **GC Wallet**, while retaining `Walmart-GC` as the repository and deployment identifier.

### 4. Cards Rows: Strict M3 List-Item Model
* **Dimensions**: Strict 48px to 56px touch targets.
* **Text Presentation**: Highly legible card number display without expanding the physical box height.
* **Amounts**: Right-aligned, tabular (mono) formatting with slight emphasis.
* **Selected Row State**: Restrained tonal primary-container highlight (`bg-[#d3e3fd]` in light theme) with subtle borders. No layout shift/jump or heavy shadows.

### 5. Sync & Status Identity: Privacy-First Chip
* **Status Pill**: Show privacy-safe, system-level labels styled as a compact inline M3 Assist Chip next to the section heading rather than a full-width block banner:
  - `Synced` only after commit/content confirmation
  - `Saved locally` / `Local inventory`
  - `Checking sync…`
  - `Review sync` with progressively disclosed recovery
* **Account Info**: Do **NOT** show full Google emails, usernames, or account handles on the primary list screen. Defer detailed credential profiles/full account details strictly to Settings.

### 6. Checkout Scanner: Passive & Inline
* **No Focus Mode**: Remove "Focus Mode," "scanner focus mode," "scanner mode," barcode modal, and separate fullscreen barcode state.
* **Passive Inline Layout**: The barcode container resides passively and inline directly inside the Checkout screen. It is scan-ready, high-contrast, and large enough for mobile/register scanners, resting in a stable surface-container (`bg-m3-surface-container`) and opening high-contrast scan-safe surfaces (`bg-white`) within its borders.
* **No Scrim Overlay**: Remove the artificial darkened scrim overlay (`bg-m3-on-surface/40`), spotlight scrim, and backdrop blurs on the checkout viewport.
* **Screen Wake Lock**: Allowed strictly as a passive, best-effort browser convenience that activates only while the Checkout tab is active and releases when navigating away.
* **Desktop Code/PIN Copy**: On desktop/fine-pointer checkout views, clicking the displayed card code or PIN display copies a single `CODE/PIN` clipboard value using the full digits-only card code and trimmed PIN. Barcode payload and generation remain unchanged.

### 7. Settings Hierarchy & Containers
* **Organization**: Preferences are grouped into clean, collapsible M3 Accordion container cards to prevent visual overload:
  - **Google connection**: Session controls and verified Sheet binding. Synchronization recovery stays progressively disclosed.
  - **Preferences**: Display options, visual themes, and local defaults.
  - **Backup & CSV Actions**: Selected-compartment CSV backup and credential-warned recovery export remain available offline in private Settings.
  - **Troubleshooting**: Diagnostics console and connection verification.
  - **Account**: Active Google session credentials and privacy scopes.

* **Uncertainty**: Checkout displays a concise provisional-balance warning and routes to existing balance review. Monetary uncertainty alone does not block checkout; used-card and credential protections remain. Do not show infrastructure jargon in the normal wallet flow.

### 8. Diagnostics & Privacy Protection
* **H1 support export**: Wallet Settings → Troubleshooting → Support diagnostics
  offers Copy sanitized JSON and Download JSON offline, with download on clipboard
  failure. Companion Queue → Support diagnostics and popup Diagnostics provide
  independent reports. Explain local-session scope, separate Companion export,
  memory loss on reload and deliberate forwarding. Export starts no checks or
  network activity. Only fixed codes/timing/build labels/Boolean flags and an
  bounded repetitions/failure summaries, overflow flags and an already-run synthetic
  test summary appear. H1.1 keeps up to 256 events in a 64 KiB UTF-8 report and
  preserves established fixed failure reasons. Troubleshooting names Support
  diagnostics; Companion retains the Queue export. Private recovery/CSV/history data
  must never be incorporated. Technical details remain progressively disclosed.
* **Diagnostics Pane**: Technical logs, sheet connection bindings, and diagnostic indicators are collapsed by default under the Troubleshooting section.
* **Zero Visual Noise**: Do not expose internal development git tracking (e.g., branch names, commit hashes), device fingerprints, or runtime file mismatches in normal Settings viewports.
* **Google Privacy Guardrail**: Google email addresses, names, and profile avatars must not leak into primary Cards or Checkout screens.

### 9. Typography: Strict M3 Type-Role System
* Use strict type rhythm, weight, contrast, and family settings (Outfit for sans-serif text, Google Sans Code/mono for tabular values/numbers).

### 10. Camera Permission Guardrail
* **Explicit Trigger Only**: Camera access is authorized only for explicit, user-initiated add-card barcode scanning. No camera permissions can be requested on application load, list pages, checkout views, or during passive navigation transitions. Standard fallback to manual entry must remain clean and functional.

---

## Reassessment and Guardrails (Reassessment Rule)

> [!CAUTION]
> **Pause and Report Rule**: Instead of forcing a change, agents must pause the workflow, log the conflict, and report to the user for reassessment if:
> 1. Strict M3 adherence worsens the real checkout/card-management task flow.
> 2. Implementation requires brittle fixed offsets or viewport hacks.
> 3. Privacy exposure would increase (such as showing account email on public Cards/Checkout views).
> 4. Sync, OAuth, data, CSV, storage, or barcode behavior would be touched unintentionally.
> 5. Visual changes exceed the authorized phase scope (e.g. editing unrelated features).
> 6. Screenshot QA shows the implementation is still visibly off despite passing build.

## Preserved interaction decisions

C3 uses the canonical `assets/icon-source.svg` identity for extension icons,
minimized launcher and GC Wallet titlebar. The extension opens passively expanded
by default; noncredential expanded/minimized/closed and position preferences are
remembered. Move/corner/reset, minimize and close controls have accessible names,
keyboard access and 48px targets on tonal light/dark surfaces; diagnostics retain
the synchronized version. Close/conceal retains the same safe page queue and
pauses capture; reopening never fills, receives, checks or resumes a batch.
Navigation disposes credentials. Ordinary cancellation is recoverable; destructive
queue clear/reset and security disposal are confirmed. Security stop pauses capture
and conceals immediately; navigation disposes credentials.
F1 opening Manual fallback pauses capture and batch progression on the selected
card, making manual confirmation deliberate without clearing queue or results.
Refill/resume remains explicit and cannot clear a submitted uncertainty fence.

C1 keeps the Companion toolbar popup compact at a preferred 344px, fitting its
containing viewport without a viewport-unit sizing feedback loop. Retain the
existing context-sensitive primary action (resume overlay on the exact checker,
otherwise open checker), Open GC Wallet and disclosed diagnostics/separate-review
fallback. Content remains vertically scrollable and usable in light/dark modes;
opening or resuming review never starts a merchant check or clears the queue.

GC Wallet is the product name; Walmart-GC remains the repository/deployment identifier. Checkout Previous/Next and swipes stop at the visible collection boundaries without cycling. The balance dialog focuses Amount Used, supports bidirectional remaining-balance arithmetic, and saves or cancels explicitly (including Escape). The passive inline checkout replaces all historical focus/fullscreen scanner overlays.

Manual and Companion / Batch share a working selection. Explicit reselection applies filter changes; changing mode or returning from the calling screen retains relevant drafts and progress. Account/context changes fence stale work. Direct transfer has explicit receive/start/return/preview/apply actions; it does not add automatic merchant execution or application.

C4 preserves disabled-action guards and explains preparation, busy ownership and
unconfirmed Send recovery. End transfer in Wallet and End Wallet transfer in
Companion are explicit transport actions; they retain saved requests, queued work
and observations. Compatible receive merges through atomic import without owning
unrelated refs. Queue/reset/security disposal retains its C3 confirmation and
document-uncertainty behavior. Replacement receive and TSV recovery are deliberate;
there is no automatic availability probe, transfer, retry or Apply.

Manual reselection is independent of optional Batch recovery. Preparing that same
selection for Companion saves requests only for remaining cards without replacing
the Manual draft or progress. Settings “Verify flagged cards” explicitly starts a
fresh Manual queue from current flags, including eligible used/provisional-zero
cards; ordinary return to review retains the existing session.

Browser inventory is stored in ordinary, unencrypted IndexedDB. Legacy localStorage is recovery input only; no stronger storage-encryption claim is made. Account details stay in Settings and credentials never enter transfer URLs, logs or persistent transport storage.

## P1.1 unified navigation

P3.1 exposes Add card alongside Review balances in populated, empty and fully
filtered Cards. Its M3 dialog uses labelled card number, PIN, recorded CAD balance
and optional notes fields, explicit Save card/Cancel, keyboard focus containment,
initial card-number focus and return to Add card. Keep the 412 × 923 layout usable
without horizontal overflow. Explain briefly that recording a card does not check
its balance. Show success only after durable local save; do not reset filters or
select a different existing card. No automatic merchant interaction or camera use.

P1.2 adds a separate Checkout Verify Balance action beside the established balance
update and used/active actions. It opens one Manual card with Save & return,
Confirm unchanged and Cancel verification; the shared shell announces Balance
Check and locks other destinations until completion/cancellation. Valid general
verification/Batch work resumes unchanged afterward. Durable save and cancellation
return to the originating accessible card and focus Verify Balance; inaccessible
origins return to Cards with heading focus. Positive recovery preserves used status
until explicit Mark Active. No merchant check starts automatically.

P1.1 authorizes the shared M3 shell with Cards, Checkout and Balance Check,
merchant total, compact sync status and private Settings. Preserve selection,
filters, per-destination scroll, Checkout/Settings drafts, Manual/Batch progress,
result drafts/preview and contextual return. Ordinary entry resumes verification;
explicit flagged entry refreshes current flags. Disable navigation during
verification commands until completion. Interactive sync status opens private
Settings without starting authentication. No credential-bearing navigation state
is persisted. Desktop remains centered within 60rem; mobile has no outer panel.

## Deferred product interactions

P2.0 implements spent reconciliation, refund watch, final checks and historical
sweeps inside the existing shared Verification selection, retaining General
verification. Purpose/freshness/quantity changes take effect only on Select cards;
working Manual/Companion drafts and progress remain until explicit reselection.
Lifecycle defaults to 20, max 50; freshness is 60 days with 30/60/90 choices.
Explain recorded zero versus applicable verified zero, the 120-day workload watch,
day-120 final due/30-day priority grace and indefinite missed/historical eligibility.
Missing dates stay missing. Known uncertainty precedes routine age filters.
Positive recovery preserves used status until explicit Mark Active; no automatic
reactivation, archive, invented refund transaction or eligibility cutoff.

The [roadmap](ROADMAP.md#product-priorities-and-deferred-work) preserves these
future UX decisions. They require separate authorization and do not authorize
standalone A4.

- Cards retains Active/Used/All, balance filters and sorting. Checkout remains
  barcode-first with bounded Previous/Next/swipes; balance, used and verification
  are distinct actions and notes remain secondary.
- Show a precise last-check timestamp in local time, the actual date for legacy
  date-only records, and “Never checked” when absent. Never invent a midnight time.
- Default shared verification ordering prioritizes uncertainty, then never checked,
  then oldest checked; expose used/zero scope and quantity explicitly.
- A single-card check opened from Checkout returns to the original accessible card
  on save or cancel. Do not lose the surrounding collection or select another card
  silently.
- Checkout Undo uses the five-action, session-only corrective-operation contract
  in the roadmap. Show feedback only after durable success, fence stale actions
  and isolate/clear history on account change; do not undo unrelated fields.
