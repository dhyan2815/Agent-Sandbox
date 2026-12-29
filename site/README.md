# Agent Sandbox website

Live at <https://dhyan2815.github.io/Agent-Sandbox/>. It shows the skills, research, visuals, design systems, docs, workflows and notebooks in this repo.

## Update it

The page is a snapshot, so rebuild it after changing content. Commit content first: the build reads tracked files and takes dates from git.

```bash
SITE_PIN=.... node site/build.mjs     # writes site/public/index.html
SITE_PIN=.... node site/check.mjs     # opens it in headless Chrome and tests it
git add site/public && git commit -m "chore(site): rebuild" && git push
```

In PowerShell, set the PIN first: `$env:SITE_PIN = '....'`. Needs Node 22+ and no packages. The push deploys it through `.github/workflows/pages.yml`.

To change the PIN, build with a new one. Never commit the PIN.

## Files

| File | What it is |
|---|---|
| `src/page.html` | Styles, markup and the app script |
| `src/gate.js` | PIN screen, decryption, tab icon |
| `build.mjs` | Collects items, then compresses and encrypts them. `HIDE` lists tracked files that stay off the site |
| `check.mjs` | Tests the built page, or a live one: `node site/check.mjs <url>` |
| `public/` | What GitHub Pages serves |

## What the PIN protects

The content is encrypted (AES-GCM, key from the PIN by PBKDF2), so the published page gives nothing away without it. Four digits can still be guessed by trying all 10,000, and this repo is public. Don't put anything on the site that has to stay secret.
