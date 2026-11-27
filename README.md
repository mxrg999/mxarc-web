# mxarc.com

Personal/company site: a minimal "living CV" + blog.

```
Payload CMS (vega CT 670, private) ──publish──▶ export content.json ──▶ builder: astro build
                                                                           ├─▶ LAN preview  https://mxarc.lab.mxarc.net
                                                                           └─▶ Cloudflare Pages (when configured) ──▶ https://mxarc.com
```

| Part | Where | What |
|---|---|---|
| `cms/` | CT 670 `web` (10.50.0.70), `https://cms.lab.mxarc.net` | Payload 3 (Next.js) + Postgres. Collections: Posts, Projects, Experience, Media; global Profile (intro, what I do, about, skills, site settings). |
| `site/` | built on CT 670, served by Cloudflare | Astro static site. Reads `CONTENT_FILE` (the CMS export), sample content otherwise. |
| `site/builder.mjs` | CT 670 | Build service: `POST /build` from the CMS, preview on :8081, `wrangler pages deploy` when Cloudflare is configured. |

Nothing on CT 670 is reachable from the internet; the builder only uploads finished files to Cloudflare.

## Everyday use
- Edit at https://cms.lab.mxarc.net (home LAN or Tailscale). Publishing a post/project or saving the Profile rebuilds the site (~30 s).
- The dashboard card shows the last build and has a **Rebuild site now** button.
- Drafts are never built.

## Develop
- `cd site && npm install && npm run dev`: uses `src/content.sample.json`.
- After changing collections: `cd cms && npx payload migrate:create <name>` (commit the migration; production runs it on start), and `npx payload generate:types` / `generate:importmap`.
- Deploy: `./deploy.sh` (copies tracked files to CT 670 and runs `docker-compose up -d --build`).

## Go live (one time)
1. **Cloudflare → Workers & Pages → Create → Pages → Direct upload**, project name `mxarc` (upload anything once, e.g. an empty index.html).
2. **Custom domains** on that project: add `mxarc.com` (and `www.mxarc.com`). Cloudflare creates the DNS records (the zone is already on Cloudflare).
3. **API token**: My Profile → API Tokens → Create → *Custom*: permission **Account · Cloudflare Pages · Edit**, only this account. Copy the **account ID** from the dashboard sidebar.
4. On CT 670: put `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `CF_PAGES_PROJECT=mxarc` in `/opt/web/.env` (chmod 600), then `cd /opt/web && docker-compose up -d builder`.
5. Press **Rebuild site now**; the status card shows "deploy: cloudflare" and the live link.

Secrets (`/opt/web/.env`): Postgres password, Payload secret, build token (generated on the CT), Cloudflare token (Max). Never in git.
