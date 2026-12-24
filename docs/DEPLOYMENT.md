# GitHub and Vercel releases

StackLab uses the existing JFeimster/stacklab repository and Vercel stacklab project. The production branch is main and the public alias is https://stacklab-beta.vercel.app.

1. Run npm run check with Node 22 or later and exercise the built site locally. See DEVELOPMENT.md for the optional browser suite.
2. Review the diff and stage only release files. Push the verified commit to main through the normal repository workflow.
3. Confirm the GitHub Actions validation job passed for the pushed commit. Check deployment readiness and the associated commit in the Vercel project.
4. Open the canonical production routes and validate their assets, sitemap, response headers and embed URLs.

The project builds with npm run build and serves dist/. The existing Vercel Git integration deploys main. The vercel.json deployment settings disable deployments from other branches. GitHub Actions provides validation independently of Vercel's deploy lifecycle.

Keep the existing production origin and CSP framing allowlist. Test authorized partner iframe ancestry in the actual host when modifying a partner page.
