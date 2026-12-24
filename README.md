<img width="1200" height="825" alt="01-site-thumbnail-compressed" src="https://github.com/user-attachments/assets/64f26304-4d57-442a-af5e-13f1722cd7d3" />

# StackLab. — v0.3.0

**Stop collecting AI tools. Start building systems.**

A local-first AI architecture toolkit by Moonshine Capital. This release includes 14 working tools, six visual themes and 24 HTML pages. No runtime packages, server-side app, sign-up, database or AI API are required.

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

All three tools export Markdown, JSON, CSV, copyable reports and browser Print / PDF. The Print command does not create a PDF automatically; select Save as PDF in the browser dialog. Phase 01 tools hold inputs in memory. Use Project Workspace to save supported Workflow Studio and Developer Toolkit artifacts in this browser. No data is submitted to any business system.

## Developer Toolkit

| Tool | Route | Implementation assets |
|---|---|---|
| Plugin Blueprint | /plugins/ | Blueprint, permission matrix, skills, file tree and optional Agent Plugins manifest |
| MCP Workshop | /mcp/ | Tool schemas, local synthetic tests, stdio server fixture and integration handoff |
| Stack Playground | /playground/ | Editable node diagram, design checks, Markdown, Mermaid and SVG |
| Build or Buy | /build-vs-buy/ | Four-scenario acquisition comparison with assumptions and cost crossings |
| Stack Challenge | /challenge/ | 30 questions, four practice modes, scoring and targeted review |
| Stack Readiness | /readiness/ | 15 weighted dimensions, independent critical flags and implementation roadmap |

The new tools export individually previewable files and ZIP archives. Use a workspace artifact JSON or a workspace backup for import and editing. Project Workspace retains v1 Workflow Forge, SkillSmith and Permission Guard artifacts, alongside the six new artifact types. Use synthetic or non-sensitive inputs.

## Deploy

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Target repository: `JFeimster/stacklab`; target URL: `https://stacklab-beta.vercel.app`. `npm run build` stages public files to `dist/` so project docs, test scripts and CI configuration are not deployed. Vercel Git settings explicitly allow `main` and disable other branches. Main deploys through the existing Vercel Git integration.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Design system](docs/DESIGN-SYSTEM.md)
- [Embedding](docs/EMBEDDING.md)
- [Source and reuse](docs/SOURCE-REFERENCES.md)
- [Roadmap](docs/PRODUCT-ROADMAP.md)
- [Development and QA](docs/DEVELOPMENT.md)

Source and bundled artwork are provided for the owner's review and authorized project use. No open-source license is assigned by this package. Choose licensing terms deliberately before public redistribution.

## Distribution

Use the [Distribution Center](https://stacklab-beta.vercel.app/distribute/) to find tool graphics and publisher kits, the [Embed Generator](https://stacklab-beta.vercel.app/embeds/) to build validated iframe or tracked-link configurations, and the [partner resources](https://stacklab-beta.vercel.app/partners/) for resource cards and ZIP kits. See [the distribution guide](docs/DISTRIBUTION.md) for asset regeneration, attribution, and editorial handoff details.
