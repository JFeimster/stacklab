# StackLab distribution

- [Distribution Center](https://stacklab-beta.vercel.app/distribute/) provides search, category filters, a shareable `?tool=<id>#tool-details` view, the promotional gallery, and the integration kit generator.
- [Partner resources](https://stacklab-beta.vercel.app/partners/) offers resource cards, linked images, tracked links, partner ZIPs and individual file exports. `?tool=<id>` preselects a tool.
- [Editorial handoff](https://stacklab-beta.vercel.app/assets/distribution/stacklab-editorial-v0.5.3.zip) packages the inventory, compatibility data, configuration recipes, briefs, three reusable schemas, and known reference URLs. Start with `README.md`. The same build publishes [handoff JSON](https://stacklab-beta.vercel.app/assets/distribution/handoff.json).

## Content and assets

The tool registry remains the source for names, IDs, descriptions, and paths. `data/distribution.registry.v1.json` records capabilities, audiences and use cases. `data/promotional-assets.registry.v1.json` records the five public raster assets per tool. Tool-specific JPEGs serve Open Graph. Every gallery asset has dimensions, alt text, file and canonical destination URL. The asset factory uses reusable HTML/CSS and SVG compositions with real, synthetic-data browser fixtures.

Rebuild the site and serve it locally at port 4178. Run `npm run promo` with Playwright installed outside this repository. Set `STACKLAB_PLAYWRIGHT` to the package location, and optionally set `STACKLAB_BROWSER_CHANNEL` (defaults to Edge) and `STACKLAB_BROWSER_URL`. The command writes the assets and manifest. Run `npm run check` afterwards. The CI and production builds use the committed optimized images and have no browser dependency.

## Destination workflows

Choose an output format, tool, and package type in the generator. Add known destination metadata and any verified editorial fields. The ZIP includes base community and partner packages for all tools. For video descriptions use direct links and check [YouTube link eligibility](https://support.google.com/youtube/answer/13748639). Article placement, video relationships, group details and publication status belong to the editorial stage with the actual source available.

The source anchors are the original Distilled Funding article, LinkedIn newsletter, supplied YouTube video, and Funding Agency Blueprint. The artifact includes source links and preserves unverified fields for editorial completion.

## Attribution and local events

Campaign links accept `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, optional `partner_id`, and legacy `source`. Use lowercase public slugs of up to 60 characters with letters, numbers, hyphens, or underscores. Channel presets identify Wix articles, pages and groups, LinkedIn, email, YouTube, partner sites, Funding Agency Blueprint, Distilled Funding, and shared links. Core same-site links carry these values while retaining existing route parameters. Keep credentials, personal details and private project names out of links. Hosting infrastructure can see URL query parameters in ordinary requests.

`window.stacklabLocalEvents()` returns the current page's most recent 60 events. A host integration can listen for the `stacklab:event` CustomEvent on `window`. Each event contains a fixed event type, a public route, display mode and sanitized attribution values. The adapter records opening tools, viewing embeds, first interaction, explicit completion hooks, export initiation, asset download requests, copied integration code, partner kit download requests, and contextual CTA selection. The adapter has no persistence or network transport. Affiliate payment and conversion accounting remain outside this release.
