# Architecture

Static root pages → shared CSS/theme modules → page controllers → pure engines → versioned JSON registries. Only the tool pages have tool controllers. Each route supports `?embed=1&theme=...` via the same engine, not a separate copy. The browser reads local JSON, renders with DOM APIs and exports files via Blob URLs. No user inputs are written to a server. `dist/` is generated from an explicit allowlist of public site paths. No build dependencies.

Data registries: brand, themes, tools, components, decision rules, workflow templates, permissions, resources, artwork provenance. Schema files are reference contracts; the built-in validator checks practical structure, references, unique IDs and release routes; it is not a general JSON Schema validator.

Decision rules are transparent, deterministic and independent of the view. The explorer reads the same component registry. The ROI formula uses monthly task volumes and net minutes saved (adapted from Distilled-Tools-Pro), realization, hourly capacity value and costs.

Version 0.1.0 includes the initial three tool engines only. Later phases can add new modules without changing the existing route contracts. The registry uses `planned` for unimplemented modules, with no dead routes.


## Developer Toolkit v0.3.0

Each public route exposes the same static editor and engine in standalone and supported embed modes. Pure modules contain builder validation, acquisition calculations, assessment scoring and export generation. Versioned question, architecture-template and readiness-model registries live in data/.

The existing stacklab-workspace-v1 key and numeric backup version remain in use. New artifacts add schemaVersion, source URLs, related references, timestamps and a structured payload. Saved project and artifact identifiers, plus fixed action selectors, are the only handoff parameters. The editor resolves user content from local storage. Import validates the full candidate before writing and rejects duplicate project or standalone artifact identifiers.

The MCP scaffold uses SDK v1 and the documented 2025-11-25 tool contract. It serves deterministic synthetic data over stdio. Planned transport, authorization and upstream data requirements appear in the handoff. Browser-side validation implements a bounded JSON Schema subset without network references or code execution.

The Agent Plugins option emits the documented portable plugin.json and included skill files. Dependencies remain design inputs until a developer configures and tests them in the intended target client. Portable manifest source and verification date appear in the scaffold README.
