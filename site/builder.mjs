// Builder for mxarc.com (runs next to the CMS on vega CT 670). Stdlib only.
//   :8080 (compose network only)  POST /build   build now (Bearer BUILD_TOKEN)   GET /status   last result
//   :8081 (LAN, via the gateway)  the latest successful build, as a static preview
// Build = copy the media files the content uses → `astro build` with the CMS export → swap into /preview
//         → if Cloudflare is configured (CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, CF_PAGES_PROJECT):
//           `wrangler pages deploy`, only when CF_DEPLOY=1 (go-live switch). Outbound only; nothing here is reachable from the internet.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import http from 'node:http'
import path from 'node:path'

const E = process.env
const TOKEN = E.BUILD_TOKEN || ''
const EXPORT = path.join(E.EXPORT_DIR || '/data/export', 'content.json')
const MEDIA = E.MEDIA_DIR || '/data/media'
const PREVIEW = E.PREVIEW_DIR || '/preview'
const APP = process.cwd()
const CF_READY = !!(E.CLOUDFLARE_API_TOKEN && E.CLOUDFLARE_ACCOUNT_ID && E.CF_PAGES_PROJECT)
const CF = CF_READY && E.CF_DEPLOY === '1'   // go-live switch: nothing is published until CF_DEPLOY=1
// Andromeda heartbeat: sanitized JSON from the gateway's pulse helper (LAN only), baked into /andromeda at build time.
const PULSE_URL = E.PULSE_URL || ''
const PULSE_FILE = path.join(process.cwd(), 'pulse.json')
const PULSE_EVERY = Number(E.PULSE_EVERY_MIN || 0)

const st = { state: 'idle', lastOk: null, lastError: null, error: null, took: null, log: [],
  deploy: CF ? 'cloudflare' : CF_READY ? 'paused (go-live switch CF_DEPLOY=0)' : 'off (no Cloudflare token yet)', lastDeploy: null,
  previewUrl: E.PREVIEW_URL || null, liveUrl: CF ? (E.LIVE_URL || null) : null }
let running = false, again = false

const log = (s) => { st.log.push(`${new Date().toISOString().slice(11, 19)} ${s}`); st.log = st.log.slice(-40); console.log(s) }
const run = (cmd, args, env = {}) => new Promise((res, rej) => {
  const p = spawn(cmd, args, { cwd: APP, env: { ...E, ...env }, stdio: ['ignore', 'pipe', 'pipe'] })
  let out = ''
  for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { out += d; out = out.slice(-6000) })
  p.on('close', (c) => (c === 0 ? res(out) : rej(new Error(`${cmd} ${args[0]} exited ${c}: ${out.slice(-800)}`))))
})

async function copyMedia(content) {
  const dir = path.join(APP, 'public', 'media')
  await fsp.rm(dir, { recursive: true, force: true })
  await fsp.mkdir(dir, { recursive: true })
  const names = new Set()
  const add = (m) => { if (m?.filename) { names.add(m.filename); for (const s of Object.values(m.sizes || {})) names.add(s.filename) } }
  add(content.profile?.photo)
  for (const x of [...(content.posts || []), ...(content.projects || [])]) {
    add(x.cover)
    for (const m of (x.html || '').matchAll(/\/media\/([^"'\s?#)]+)/g)) names.add(decodeURIComponent(m[1]))
  }
  for (const m of (content.profile?.aboutHtml || '').matchAll(/\/media\/([^"'\s?#)]+)/g)) names.add(decodeURIComponent(m[1]))
  let n = 0
  for (const f of names) {
    const src = path.join(MEDIA, path.basename(f))
    if (fs.existsSync(src)) { await fsp.copyFile(src, path.join(dir, path.basename(f))); n++ }
  }
  return n
}

// Second whitelist on our side: only these keys/types ever reach the public site.
function cleanPulse(p) {
  const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : null)
  const bool = (x) => (typeof x === 'boolean' ? x : null)
  return {
    at: num(p.at), online: bool(p.online), orbits: num(p.orbits), flow: num(p.flow),
    shield: num(p.shield), shield_pct: num(p.shield_pct), memory_tb: num(p.memory_tb), snapshots: num(p.snapshots),
    backup_ok: bool(p.backup_ok),
    mind: p.mind ? { awake: bool(p.mind.awake), minds: num(p.mind.minds) } : null,
    stars: Array.isArray(p.stars) ? p.stars.slice(0, 8).map((x) => ({ kind: x.kind === 'storage' ? 'storage' : 'compute', name: ['Orion', 'Vega', 'Atlas'].includes(x.name) ? x.name : null, on: !!x.on, load: num(x.load) ?? 0 })) : [],
  }
}
async function fetchPulse() {
  if (!PULSE_URL) return
  try {
    const r = await fetch(PULSE_URL, { signal: AbortSignal.timeout(10000) })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    await fsp.writeFile(PULSE_FILE, JSON.stringify(cleanPulse(await r.json())))
    log('pulse ok')
  } catch (e) { log(`pulse unavailable (${e.message}); keeping the last one`) }
}

async function build() {
  if (running) { again = true; return }
  running = true; st.state = 'building'; st.error = null
  const t0 = Date.now()
  try {
    const content = JSON.parse(await fsp.readFile(EXPORT, 'utf8'))
    log(`export ${content.exportedAt}: ${content.posts.length} posts, ${content.projects.length} projects, ${content.experience.length} experience`)
    log(`media: ${await copyMedia(content)} files`)
    await fsp.rm(path.join(APP, 'dist'), { recursive: true, force: true })
    await fetchPulse()
    await run('npx', ['astro', 'build'], { CONTENT_FILE: EXPORT, PULSE_FILE: fs.existsSync(PULSE_FILE) ? PULSE_FILE : '' })
    log('astro build ok')
    await fsp.mkdir(PREVIEW, { recursive: true })   // preview is a volume: replace its contents in place
    for (const f of await fsp.readdir(PREVIEW)) await fsp.rm(path.join(PREVIEW, f), { recursive: true, force: true })
    await fsp.cp(path.join(APP, 'dist'), PREVIEW, { recursive: true })
    if (CF) {
      st.state = 'deploying'
      await run('wrangler', ['pages', 'deploy', 'dist', '--project-name', E.CF_PAGES_PROJECT, '--branch', 'main', '--commit-dirty=true'])
      st.lastDeploy = new Date().toISOString(); log('deployed to Cloudflare Pages')
    }
    st.state = 'ok'; st.lastOk = new Date().toISOString(); st.took = Math.round((Date.now() - t0) / 1000)
  } catch (e) {
    st.state = 'failed'; st.error = String(e.message || e).slice(0, 600); st.lastError = new Date().toISOString(); log(`FAILED: ${st.error}`)
  } finally {
    running = false
    if (again) { again = false; setTimeout(build, 500) }
  }
}

http.createServer((req, res) => {
  const ok = TOKEN && req.headers.authorization === `Bearer ${TOKEN}`
  const json = (code, body) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)) }
  if (!ok) return json(401, { error: 'unauthorized' })
  if (req.method === 'POST' && req.url === '/build') { void build(); return json(202, { queued: true, state: st.state }) }
  if (req.method === 'GET' && req.url === '/status') return json(200, st)
  json(404, { error: 'not found' })
}).listen(8080)

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml',
  '.xml': 'application/xml', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.pdf': 'application/pdf', '.txt': 'text/plain', '.ico': 'image/x-icon' }
http.createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  let f = path.join(PREVIEW, path.normalize(p).replace(/^(\.\.[/\\])+/, ''))
  if (!f.startsWith(PREVIEW)) { res.writeHead(400); return res.end() }
  try {
    if ((await fsp.stat(f)).isDirectory()) f = path.join(f, 'index.html')
    const body = await fsp.readFile(f)
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache',
      'X-Robots-Tag': 'noindex' })
    res.end(body)
  } catch {
    const nf = path.join(PREVIEW, '404.html')
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
    res.end(fs.existsSync(nf) ? await fsp.readFile(nf) : 'Not built yet')
  }
}).listen(8081)

log(`builder up; deploy: ${st.deploy}`)
if (fs.existsSync(EXPORT)) void build()
// Keep the Andromeda page's heartbeat fresh (each run is a full build + deploy, so keep this to a few per day).
if (PULSE_URL && PULSE_EVERY >= 30) setInterval(() => { if (fs.existsSync(EXPORT)) void build() }, PULSE_EVERY * 60e3)
