# GC Wallet Companion

The bookmarklet and extension share the manual session, review UI, Batch v1 wire rules, batch policy and merchant adapter. `version.json` is the version authority. The extension hosts the review in an extension-origin frame; the bookmarklet uses an in-page closed shadow root and a local bridge to the same merchant adapter. As with the original bookmarklet, the merchant page and its scripts share the page's security context; use the extension when extension-origin isolation is required.

Importing a request never submits a check. Auto proceed defaults to Off; choosing 10, 25 or 50 and explicitly starting permits a foreground batch. Checks continue to the selected target or until the queue is empty, with 1.4 seconds between submissions. Stop on a challenge, mismatch, timeout or unexpected dialog. No background checks, automatic retries or direct wallet writes are performed.

An explicit visible form-local card-number/PIN rejection stops capture and the
batch promptly, retaining the selected pending card, remaining queue and saved
results. Inspect the card or choose **Skip selected card**, then explicitly Start
the remaining batch. Rejection never saves a balance or proves a card invalid or
exhausted. Preexisting or ambiguous messages cannot authorize a result. After a
submitted check is interrupted, ambiguous or times out, reload the checker before
another assisted capture; its late response remains untrusted. No merchant error
is cleared by Companion. Native inline markup has not been captured; detection
uses conservative form-local alert/live-region fixtures and requires native
acceptance separately.

Paste requests explicitly into Queue. In Results, optional automatic copy exports verified linked results after a completed batch. If clipboard writing fails, the packet is selected for manual copy. Queue and results have separate clear actions. The bookmarklet offers explicit restoration of original bookmarklet history into an unused companion history; the original storage is retained. Extension users can restore an exported original history backup in an unused companion history.

For direct extension transfer, select and **Send to Companion** in Wallet. Open
the official checker and the extension overlay, open Queue, then choose **Receive
Wallet cards**. Choose a target and explicitly start. In Results choose **Send
results to Wallet**; return to Wallet, **Receive Companion results**, review the
preview and explicitly Apply. Partial results are supported. Expired/interrupted
transport retains the existing copy/paste fallback; it never resumes checks.

Prepare saves request references before Send becomes available. A failed or
unconfirmed Send keeps its reservation until **End transfer**; then explicitly
send the saved requests again, or copy/paste them. A busy extension may belong to
another Wallet tab: end that tab's transfer deliberately. Receive can merge
compatible pending rows and matching history, preserving unrelated work. A
conflict imports nothing and releases that received reservation. Only observations
whose refs belong to the received request can return directly. Pause, Cancel
check, End batch and same-page close/reopen retain it; confirmed Clear queue,
Reset session, security stop and navigation dispose it. After worker restart or
expiry, End the old transfer in Wallet and use saved requests/TSV explicitly.
Saved noncredential observations remain independently recoverable.
**End Wallet transfer** in Companion releases its transport correlation while
retaining the queue and history; use it before receiving a replacement request.

Build with `python3 build.py`; `stage_release.py` creates a Dev pair from a clean committed source revision. See [distribution policy](DISTRIBUTION.md). The included original bookmarklet is retained as a recovery and parity benchmark. Never include real credentials in tests, logs, reports or backups. Hosted loading, native clipboard behavior and ordinary-use acceptance depend on the target browser and site policy and must be verified separately.
