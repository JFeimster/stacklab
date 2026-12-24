# Design system

Capital Stack is the default, sourced from Commission Estimator variant-1 CSS: near-black #080808, panel #111111, input #0C0C0C, accent #00F23D, active #24FF5B, text #F7F7F4, muted #9A9A95, rules #2A2A2A, error #FF4D4D. Barlow Condensed / Public Sans / IBM Plex Mono are declared from the original source; hosted Google Fonts are optional presentation resources, with system fallbacks. No font binaries bundled. Black and white utility panels, sharp borders, bands, compact data fields, large typography and purposeful dots. Marketing hierarchy inspired by Agency Launch Funnel variant-2, using consistent StackLab tokens.

The original SVG stack glyph and wordmark are independent StackLab marks, not a recreation of Moonshine's brand slashes. The logo is a proposed design, not trademark-cleared.

Six themes: Capital Stack (production default), Protocol Grid (centered graph-grid, red), Agency Signal (orange, split technical desk), Broker's Manifesto (paper, hard shadows, acid lime), Voltage FinOS (lime/cyan metrics), Blueprint Press (paper, cobalt technical panel and serif headlines). Alternative themes are adaptations of the supplied archive, not pixel-perfect clones. Design data is in `data/design-themes.registry.json` and source reference excerpts in `data/design-source-reference.json`.

Theme precedence: valid URL theme > stored theme preference > Capital Stack. Embeds use explicit theme or Capital Stack and do not change saved preferences. Mobile breakpoints at 800px and 500px; input/result columns stack. Use keyboard focus, readable text, labels, responsive tables and reduced-motion preference.
