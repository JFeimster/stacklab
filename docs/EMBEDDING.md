# Embed integration

Standalone: `/advisor/`, `/explorer/`, `/roi/`. Same route in embed mode, e.g. `https://stacklab-beta.vercel.app/advisor/?embed=1&theme=capital-stack`.

```html
<iframe src="https://stacklab-beta.vercel.app/advisor/?embed=1&amp;theme=capital-stack" title="StackLab AI Stack Advisor" width="100%" height="1100" loading="lazy" style="border:0;"></iframe>
```

Use `/embeds/` for generated markup. Adjust fixed height to your layout (ROI starts at 1600px). Framing is initially restricted by Vercel `frame-ancestors` to self, Distilled Funding and Wix domains. Actual Wix nested-frame ancestry may require a reviewed additional origin; validate after deployment, do not use a permissive wildcard just to make an embed work. External partners need explicit framing allowlist expansion. Wix groups may not support arbitrary embeds; link to the tool instead.

The embed child sends height messages only to an allowed origin resolved from document.referrer. On a parent page you control, use the following listener with a reference to the actual iframe. A restrictive referrer policy may suppress messages; fixed-height embeds remain usable. This protocol is implemented but real cross-origin behavior is pending browser deployment QA.

```js
const frame = document.querySelector('#stacklab-frame');
window.addEventListener('message', e => {
  if (e.origin !== new URL(frame.src).origin || e.source !== frame.contentWindow) return;
  const d = e.data;
  if (d?.type !== 'STACKLAB_EMBED_HEIGHT' || d.path !== new URL(frame.src).pathname) return;
  if (!Number.isFinite(d.height) || d.height < 100 || d.height > 30000) return;
  frame.style.height = Math.ceil(d.height + 8) + 'px';
});
```

Use non-sensitive source labels only. No analytics event collection in v0.1.0. Tool inputs never leave the page automatically.


## Developer Toolkit embeds

Build or Buy, Stack Challenge, Stack Readiness, Plugin Blueprint and MCP Workshop are available from the embed catalog. Open Stack Playground standalone for its diagram and relationship editor. The generated iframe and standalone routes share the same HTML, theme manager and tool engines.

Browser policies can partition or block local storage inside third-party iframes. A project saved in an embedded context may be unavailable in the standalone tab. Open the standalone tool for regular workspace access, or use an artifact JSON download and import where allowed. A host iframe sandbox may also require download and script permissions.
