# Development and validation

Use Node 22+. `npm test` executes pure logic and export tests, including exhaustive allowed advisor inputs. `npm run validate` checks page metadata, internal routes, local assets, registry consistency and parseable JSON. `npm run build` creates an allowlisted static `dist/`. `npm start` serves that output locally with security headers matching the intended deployment (localhost exceptions for development).

Actual QA: Node tests and build passed. Local browser navigation was blocked by the execution environment's administrator policy, so offline Chromium rendering used actual source HTML/CSS and JS modules with mocked JSON transport and history. See `QA-RESULTS.json`. Screenshots use system fonts, not downloaded web fonts. Windows PowerShell, actual URL/storage persistence, real-origin CSP, clipboard/print, cross-origin messaging and live Vercel/Wix must be verified by the owner after local install or deployment. This is a local release candidate, not a production-deployment claim.

Security: CSP, no external user-data submission, explicit framing allowlist, no secrets, DOM textContent, input bounds, CSV formula protection, approved origin checks. Google-hosted typography is optional and normal font requests may expose ordinary request metadata. Avoid sensitive inputs and URL source labels. Formal WCAG conformance and third-party security audit are not claimed.

Optional offline fixture: install Python Playwright in your own environment, install its Chromium browser, then run `python tests/browser-offline.py`. It is not a production-origin test.
