# Architecture

Static root pages → shared CSS/theme modules → page controllers → pure engines → versioned JSON registries. Only the tool pages have tool controllers. Each route supports `?embed=1&theme=...` via the same engine, not a separate copy. The browser reads local JSON, renders with DOM APIs and exports files via Blob URLs. No user inputs are written to a server. `dist/` is generated from an explicit allowlist of public site paths. No build dependencies.

Data registries: brand, themes, tools, components, decision rules, workflow templates, permissions, resources, artwork provenance. Schema files are reference contracts; the built-in validator checks practical structure, references, unique IDs and release routes; it is not a general JSON Schema validator.

Decision rules are transparent, deterministic and independent of the view. The explorer reads the same component registry. The ROI formula uses monthly task volumes and net minutes saved (adapted from Distilled-Tools-Pro), realization, hourly capacity value and costs.

Version 0.1.0 includes the initial three tool engines only. Later phases can add new modules without changing the existing route contracts. The registry uses `planned` for unimplemented modules, with no dead routes.
