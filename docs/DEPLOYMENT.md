# GitHub and Vercel setup (manual)

1. Install Node.js 22+ and Git if needed. Run the self-contained PowerShell installer or extract the ZIP to a new StackLab folder (not both). Run `npm run check` then `npm start` from the project root. Open http://localhost:8080 and test all three tools, theme persistence, downloads and embed mode. Do not push if local tests fail.
2. Create an EMPTY repository under JFeimster named `stacklab` at https://github.com/new. Confirm name availability; choose visibility and license deliberately. Do not initialize README, license or gitignore if pushing this package. Verify it is empty. Then run the following in the new local folder only.

```powershell
Set-Location "C:\Users\jason\OneDrive\Desktop\ChatGPT Projects\StackLab"
if (Test-Path .git) { throw 'Existing Git repository; inspect before proceeding.' }
$root = (Get-Location).Path
if ((git rev-parse --show-toplevel 2>$null) -and $LASTEXITCODE -eq 0) { throw 'Folder is inside an existing Git repository.' }
npm run check
if ($LASTEXITCODE -ne 0) { throw 'Validation failed.' }
git init -b main
if ($LASTEXITCODE -ne 0) { throw 'Git init failed.' }
git add .
if ($LASTEXITCODE -ne 0) { throw 'Git add failed.' }
git commit -m "Initial StackLab v0.1.0 interactive toolkit"
if ($LASTEXITCODE -ne 0) { throw 'Commit failed.' }
git remote add origin https://github.com/JFeimster/stacklab.git
if ($LASTEXITCODE -ne 0) { throw 'Remote setup failed.' }
git push -u origin main
if ($LASTEXITCODE -ne 0) { throw 'Push failed; inspect remote and credentials.' }
git status -sb
```

3. Verify the GitHub Actions validation job succeeds. In Vercel, import the GitHub repo into your intended team, project name `stacklab` if available. Framework Other, repository root, build command `npm run build`, output directory `dist`, Node 22.x, no environment variables. Production branch `main`; `vercel.json` disables Git deployment for other branches. Verify actual project settings match. GitHub Actions validates but is not itself a Vercel release gate; use supported deployment checks if available, or run tests before merging to main.
4. After deployment, confirm the assigned public URL. If the proposed hostname is unavailable, update `data/brand.config.json`, canonical/OG URLs, sitemap, robots, and embed generator origin before publishing public links. Test all tool routes, direct URL theme selection, embed mode, same-origin data fetch, actual CSP headers, fonts, download/copy/print, mobile widths and Wix iframe ancestry. Do not publish Wix changes until separately authorized.

No API tokens, Supabase, paid AI or new services are required. Hosting plan and public/commercial deployment eligibility should be checked against the selected Vercel account. No external resources were created during preparation.
