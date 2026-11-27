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

## Go live
Done 2026-11-27: Cloudflare API token `mxarc-pages` (DNS Edit on mxarc.com + Cloudflare Pages Edit, expires 2027-11-27) saved in `/opt/web/.env` by `~/setup-mxarc-cloudflare.sh` (account ID read from the zone); Pages project **`mxarc`** created (`mxarc.pages.dev`, no deployment yet).

**Live since 2026-11-27.** `CF_DEPLOY=1` in `/opt/web/.env`: every CMS save / builder start builds and deploys to Pages. Custom domains `mxarc.com` + `www.mxarc.com` attached; DNS = proxied CNAMEs to `mxarc.pages.dev` (email MX/SPF/DKIM records untouched). To pause publishing: set `CF_DEPLOY=0` and `docker-compose up -d builder` (the live site stays as last deployed).

Secrets (`/opt/web/.env`): Postgres password, Payload secret, build token (generated on the CT), Cloudflare token (Max). Never in git.
