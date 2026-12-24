# StackLab embedding

Use [Embed Generator](https://stacklab-beta.vercel.app/embeds/) for validated iframe HTML, a responsive wrapper, Wix fixed-height markup or site URL, a tracked standalone URL, and an image-link fallback. The same tool route and engine serve both modes. A theme is selected using the existing `theme` parameter. Stack Playground and Project Workspace use standalone links. The other 12 tools have iframe configurations, with project-dependent flows marked conditional in the catalog.

The production `frame-ancestors` policy allows StackLab, Distilled Funding and its subdomains, and subdomains of `wixsite.com` and `wix.com`. Every ancestor must be allowed. Partners elsewhere should use the linked image, resource card or direct link. The published policy can be reviewed in `vercel.json`.

## Fixed height and Wix

Choose an article, resource, partner, workbench, mobile, or educational profile. The width and height are starting values. Tool results and assessments can exceed the initial viewport, in which case users can scroll inside the frame or follow its standalone link. The community profile produces links and linked-image markup.

For the applicable Wix surface, use its Embed HTML or Embed Site control with the HTTPS source and its own desktop/mobile outer dimensions. Check the actual ancestor chain, sandbox, clipboard, downloads, scrolling and mobile layout in the relevant Wix editor and published page. See the [Wix page guidance](https://support.wix.com/en/article/wix-editor-embedding-a-site-or-a-widget) and [Wix blog guidance](https://support.wix.com/en/article/wix-blog-adding-html-code-to-a-blog-post). For groups, use the supplied image and link until the specific surface is verified.

## Optional parent resize listener

On a permitted parent you control, load this logic from a host script. Install the listener before setting the iframe source, then use the generated fixed height as the fallback. A restricted referrer or sandbox can suppress messages. Use the exact iframe instance and origin.

```js
const frame = document.querySelector('#stacklab-frame');
window.addEventListener('message', event => {
  const url = new URL(frame.src);
  if (event.origin !== url.origin || event.source !== frame.contentWindow) return;
  const data = event.data;
  if (data?.type !== 'STACKLAB_EMBED_HEIGHT' || data.path !== url.pathname ||
      !Number.isInteger(data.height) || data.height < 100 || data.height > 30000) return;
  frame.height = data.height + 8;
});
```

The payload carries only the message type, tool URL path, and content height. The child checks the parent origin from the referrer against the existing policy and sends to that exact origin. Local-only loopback exceptions apply when the tool itself runs on loopback.

## Storage and browser features

Browser storage may be partitioned or denied. Save and workspace-backed handoffs can fail or use a different browser partition. Use the standalone link to access the normal browser workspace, or export/import a compatible artifact. Clipboard and downloads can be restricted by the host and browser. Preserve the fallback and test under the actual sandbox policies. Check the catalog for tool-specific limitations.
