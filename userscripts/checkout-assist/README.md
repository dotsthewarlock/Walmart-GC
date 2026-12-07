# Walmart Checkout Assist v0.1.0

Standalone candidate; not a production release until required review and CI pass. Install Tampermonkey, then open the released `.user.js` URL. Open Walmart Canada checkout and Edit payment. Keep the default zero-balance filter enabled. Review the displayed count and start removal; more than five requires confirmation. Stop prevents further actions. Inspect any timeout or open dialog manually. No order submission, network requests, or credential storage. Disable or uninstall the script to roll back the initial release.

Run `node tests/eligibility.cjs` from this directory for dependency-free syntax and eligibility checks. Native selector and confirmation lifecycle acceptance remain user-performed. A disabled card checkbox alone is not evidence of zero balance.
