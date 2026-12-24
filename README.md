<img width="1200" height="825" alt="01-site-thumbnail-compressed" src="https://github.com/user-attachments/assets/64f26304-4d57-442a-af5e-13f1722cd7d3" />

# StackLab. — v0.2.0

**Stop collecting AI tools. Start building systems.**

A local-first AI architecture toolkit by Moonshine Capital. This release includes eight working tools, six visual themes and eighteen HTML pages. No runtime packages, server-side app, sign-up, database or AI API are required.

## Run locally (Node.js 22+)

```powershell
Set-Location "C:\Users\jason\OneDrive\Desktop\ChatGPT Projects\StackLab"
npm run check
npm start
```

Open http://localhost:8080. Stop the server with Ctrl+C. If you prefer Python, run `npm run build`, then `python -m http.server 8080 --directory dist` (Python preview omits the production security headers). Avoid opening HTML directly with file:// because browser module and fetch behavior differs.

## Tools

| Tool | Route | Function |
|---|---|---|
| Stack Advisor | `/advisor/` | Rules-based architecture recommendations, templates, controls and reports |
| Stack Explorer | `/explorer/` | Interactive four-way comparison and individual component guide |
| Stack Economics | `/roi/` | Monthly workflow capacity model, costs, payback, rankings and editable assumptions |

`/tools/` shows the catalog and explicitly labeled roadmap. `/embeds/` generates iframe snippets. `/themes/` previews six variants. `/resources/` links the article, newsletter and video. `/developers/` describes actual technical capabilities.

All three tools export Markdown, JSON, CSV, copyable reports and browser Print / PDF. The Print command does not create a PDF automatically; select Save as PDF in the browser dialog. Tool inputs stay in memory until the page is reloaded; only the theme preference may persist locally. No data is submitted to any business system.

## Deploy

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Target repository: `JFeimster/stacklab`; target URL: `https://stacklab-beta.vercel.app` (both subject to availability and owner approval). `npm run build` stages public files to `dist/` so project docs, test scripts and CI configuration are not deployed. Vercel Git settings explicitly allow `main` and disable other branches. No deployment is part of this release.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Design system](docs/DESIGN-SYSTEM.md)
- [Embedding](docs/EMBEDDING.md)
- [Source and reuse](docs/SOURCE-REFERENCES.md)
- [Roadmap](docs/PRODUCT-ROADMAP.md)
- [Development and QA](docs/DEVELOPMENT.md)

Source and bundled artwork are provided for the owner's review and authorized project use. No open-source license is assigned by this package. Choose licensing terms deliberately before public redistribution.
