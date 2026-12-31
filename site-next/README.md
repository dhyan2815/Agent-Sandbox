# Agent Workbench website

The repo's skills, research, visuals, designs, docs, workflows and notebooks, behind a PIN. Content is read from tracked files at build time, so a push rebuilds it.

The app is one page of plain JavaScript (`public/index.html`, `app.js`, `gate.js`). Next.js checks the PIN (`app/api/login`, `proxy.ts`) and serves the files. `scripts/content.mjs` writes the content to `public/data/`: the card list loads first, and each item's text loads when the pointer or focus reaches it.

## Run

For local runs, put `SITE_PIN` and `SITE_SECRET` in `site-next/.env.local` (ignored by git). Next.js reads it itself.

```bash
npm ci
SITE_PIN=.... SITE_SECRET=any-long-string npm run dev    # PowerShell: set $env:SITE_PIN and $env:SITE_SECRET first
npm run build && npm run check                           # tests the gate and every page
```

## Deploy on Vercel

1. Import the GitHub repo and set **Root Directory** to `site-next`. Keep "Include source files outside of the Root Directory" on.
2. Environment variables: `SITE_PIN`, `SITE_SECRET` (long random string), `VERCEL_DEEP_CLONE=true` (for correct dates).
3. Firewall → add a rate-limit rule: path `/api/login`, method POST, 5 requests per 60 s per IP, then deny. A 4-digit PIN needs this.

Deploy through the Git connection: the build reads git history, which a CLI upload doesn't include.
