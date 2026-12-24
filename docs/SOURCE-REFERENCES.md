# Sources and reuse decisions

Editorial source: approved `ChatGPT-Plugins-vs-Apps.md`, published at https://www.distilledfunding.com/post/chatgpt-plugins-vs-apps-skills-mcp (research dated December 23, 2026). Sections: four-way matrix, practical business examples, permissions and decision framework. The companion YouTube video https://youtu.be/jwv2UVeO0KA and newsletter https://www.linkedin.com/pulse/stop-collecting-ai-tools-start-building-ai-powered-systems-feimster-mosef are linked. Existing user artwork optimized to WebP and recorded in `data/source-assets.registry.json`. The static decision framework graphic was not imported because the original article framework is clearer as structured rules.

Source-code inspection (read-only):
- `JFeimster/flash-ui-portfolio/sites/commission-estimator/variant-1/{index.html,style.css}`: verified palette, type stack, header bands and input/result layout, adapted to independent brand.
- `JFeimster/flash-ui-portfolio/sites/affiliate-agency-launch-funnel/variant-2/{index.html,style.css}`: marketing hierarchy and bold contrast, no legacy claims reused.
- `JFeimster/distilled-funding-tools/resources/ai-loan-broker-roi/resource.json` and `components/templates/LeadMagnetTemplate.tsx`: resource distribution pattern.
- `JFeimster/Distilled-Tools-Pro/ai-loan-broker-roi/index.html`, `assets/js/tools/roi-engine.mjs`: monthly capacity-value formula, ranking, bounded inputs and zero-cost edge cases reused in the general-purpose calculator. Embed protocol adapted from documented origin checks.
- `JFeimster/funding-workflow-builder`, `JFeimster/SMB-AI-Builder`, `JFeimster/ai-ops-workbench`: README-level inspection for overlap; full code audits deferred to future workflow/developer phases. These are existing complementary products, not required dependencies.
- `transferable-design-themes-v1.3.0.zip` and `moonshine-design-themes.registry.json`: source records extracted for applicable theme directions. Source CSS supersedes archive estimates for Capital Stack.

Live reference-site rendering could not be independently verified through web retrieval earlier in the conversation; GitHub source and local archives were used. Platform account eligibility is intentionally not hardcoded into the tools. Link to official documentation for current details; no new OpenAI capability claims are made.


## Developer Toolkit platform sources

Verified 2026-12-24.

- [OpenAI plugin packaging](https://developers.openai.com/plugins/build/plugins) and the [Agent Plugins manifest schema](https://agent-plugins.org/schemas/1.0.0/plugin.schema.json) inform the portable manifest and skill file layout.
- [MCP tools, 2025-11-25](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) and the [TypeScript SDK v1 server guide](https://ts.sdk.modelcontextprotocol.io/server) inform the generated local stdio fixture.
- [StackLab terminology article](https://www.distilledfunding.com/post/chatgpt-plugins-vs-apps-skills-mcp) informs the domain terminology. Question examples and scoring weights are authored StackLab training and planning material.
