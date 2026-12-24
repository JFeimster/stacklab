# Development and validation

Use Node 22+. `npm test` executes pure logic and export tests, including exhaustive allowed advisor inputs. `npm run validate` checks page metadata, internal routes, local assets, registry consistency and parseable JSON. `npm run build` creates an allowlisted static `dist/`. `npm start` serves that output locally with security headers matching the intended deployment (localhost exceptions for development).

Release QA records live in QA-RESULTS.json. Phase 03 also has a real-origin Edge/Chromium browser suite in tests/browser-developer.mjs. Build and start the static site first. Install Playwright separately from the app, point STACKLAB_PLAYWRIGHT at that package if needed, and run node tests/browser-developer.mjs. Set STACKLAB_BROWSER_URL to the server URL (the suite defaults to http://127.0.0.1:4178) and STACKLAB_BROWSER_CHANNEL=msedge to use installed Edge. The suite creates a fresh browser context and exercises test data only.

Security: CSP, no external user-data submission, explicit framing allowlist, no secrets, DOM textContent, input bounds, CSV formula protection, approved origin checks. Google-hosted typography is optional and normal font requests may expose ordinary request metadata. Avoid sensitive inputs and URL source labels. Formal WCAG conformance and third-party security audit are not claimed.

Optional offline fixture: install Python Playwright in your own environment, install its Chromium browser, then run `python tests/browser-offline.py`. It is not a production-origin test.

The static build fills showcase sections from the tool, promotional asset, and learning resource registries. The public `data/learning-resources.registry.v1.json` keeps the publisher, article and cover sources alongside the local WebP assets. Update those records after checking published destinations and the relationship between each video and article. Run `node tests/browser-showcase.mjs` using the browser settings above to check the built pages and live YouTube playback. Set `STACKLAB_SCREENSHOTS` to capture the rendered pages.


## Phase 03 development

- Run npm run check on Node 22 or later. Start the built static site with npm start.
- Developer Toolkit engines are in assets/js/tool-engines and editor controllers in assets/js/pages/developer-*.
- Record platform-source changes in SOURCE-REFERENCES.md and update the source date only after verification.
- Workspace artifact shape is specified in schemas/developer-artifact.schema.json. Runtime validation also checks graph references and legacy v1 contracts.
- Test scaffold ZIP contents and synthetic MCP stdio separately from the site. The example's npm packages are part of the downloaded fixture, with no runtime package dependency for StackLab.
