<img width="1200" height="825" alt="01-site-thumbnail-compressed" src="https://github.com/user-attachments/assets/64f26304-4d57-442a-af5e-13f1722cd7d3" />

# StackLab

StackLab is a local-first AI architecture toolkit by Moonshine Capital. Use it to choose AI components, design workflows and approval controls, and estimate recovered working capacity. The site runs in the browser with six themes and requires no account or AI API key.

[Open StackLab](https://stacklab-beta.vercel.app/) · [Browse the tool catalog](https://stacklab-beta.vercel.app/tools/) · [Visit the Learning Hub](https://stacklab-beta.vercel.app/resources/)

## Run locally

With Node.js 22 or later, run these commands from the repository root:

```sh
npm run check
npm start
```

Open [http://localhost:8080](http://localhost:8080). The first command runs tests, validates the static files and builds `dist/`. The second serves that build locally. Press Ctrl+C to stop the server.

## Live tools

| Area | Tool | Use it to |
|---|---|---|
| Plan | [Stack Advisor](https://stacklab-beta.vercel.app/advisor/) | Get a rules-based architecture recommendation. |
| Plan | [Stack Explorer](https://stacklab-beta.vercel.app/explorer/) | Compare plugins, apps, skills, and MCP. |
| Plan | [Stack Economics](https://stacklab-beta.vercel.app/roi/) | Estimate recovered working time and capacity value under your assumptions. |
| Workflow Studio | [Workflow Forge](https://stacklab-beta.vercel.app/workflows/) | Map stages, responsibilities, and approval gates. |
| Workflow Studio | [SkillSmith](https://stacklab-beta.vercel.app/skills/) | Turn a repeatable task into a draft skill. |
| Workflow Studio | [Permission Guard](https://stacklab-beta.vercel.app/permissions/) | Map actions to authorized scope, review, and stop conditions. |
| Workflow Studio | [Template Library](https://stacklab-beta.vercel.app/templates/) | Find workflow templates and open them in the editor. |
| Workflow Studio | [Project Workspace](https://stacklab-beta.vercel.app/workspace/) | Organize, reopen, and back up browser-local artifacts. |
| Developer Toolkit | [Plugin Blueprint](https://stacklab-beta.vercel.app/plugins/) | Plan a plugin and export a scaffold. |
| Developer Toolkit | [MCP Workshop](https://stacklab-beta.vercel.app/mcp/) | Define tool contracts and test synthetic inputs. |
| Developer Toolkit | [Stack Playground](https://stacklab-beta.vercel.app/playground/) | Diagram components and their relationships. |
| Developer Toolkit | [Build or Buy](https://stacklab-beta.vercel.app/build-vs-buy/) | Compare adopting, building, configuring, or combining tools. |
| Developer Toolkit | [Stack Challenge](https://stacklab-beta.vercel.app/challenge/) | Practice architecture decisions with a scored assessment. |
| Developer Toolkit | [Stack Readiness](https://stacklab-beta.vercel.app/readiness/) | Assess implementation readiness and prioritize blockers. |

The [product roadmap](docs/PRODUCT-ROADMAP.md) tracks planned work separately.

## Browser storage, exports, and embeds

Stack Advisor inputs, Stack Explorer selections, and Stack Economics calculator edits are held in page memory. Project Workspace stores projects and saved Workflow Studio or Developer Toolkit artifacts in this browser’s local storage. Export a workspace backup as JSON before switching browsers or clearing site data. Use fictional or non-sensitive inputs.

Stack Advisor, Stack Explorer, and Stack Economics offer Markdown, JSON, and CSV downloads, copying, and browser printing. Workflow Studio and Developer Toolkit formats vary by tool and include Markdown, JSON, and downloadable artifacts such as `SKILL.md` or ZIP bundles.

The [Embed Generator](https://stacklab-beta.vercel.app/embeds/) provides iframe configurations for supported tools, tracked standalone links, and image-link fallbacks. Stack Playground and Project Workspace use standalone links. The [Distribution Center](https://stacklab-beta.vercel.app/distribute/) and [partner resources](https://stacklab-beta.vercel.app/partners/) provide publishing assets and kits.

## Documentation

- [Architecture](docs/ARCHITECTURE.md) and [design system](docs/DESIGN-SYSTEM.md)
- [Development and validation](docs/DEVELOPMENT.md) and [deployment](docs/DEPLOYMENT.md)
- [Embedding](docs/EMBEDDING.md) and [distribution](docs/DISTRIBUTION.md)
- [Source references and reuse](docs/SOURCE-REFERENCES.md) and [changelog](CHANGELOG.md)

Source and bundled artwork are provided for the owner's review and authorized project use. No open-source license is assigned by this package. Choose licensing terms deliberately before public redistribution.
