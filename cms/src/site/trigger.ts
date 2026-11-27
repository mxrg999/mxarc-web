import type { Payload } from 'payload'
import { exportSite } from './export'

// Any content change → (debounced) export snapshot → ask the builder to build (and deploy, if configured).
const BUILDER = process.env.BUILDER_URL || 'http://builder:8080'
const TOKEN = process.env.BUILD_TOKEN || ''
let timer: NodeJS.Timeout | null = null

export function scheduleBuild(payload: Payload, delayMs = 4000) {
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    timer = null
    void runBuild(payload)
  }, delayMs)
}

export async function runBuild(payload: Payload) {
  try {
    const counts = await exportSite(payload)
    const r = await fetch(`${BUILDER}/build`, { method: 'POST', headers: { Authorization: `Bearer ${TOKEN}` } })
    payload.logger.info(`site: exported ${JSON.stringify(counts)}, builder answered ${r.status}`)
    return { ok: r.ok, counts }
  } catch (e) {
    payload.logger.error(`site: export/build failed: ${e}`)
    return { ok: false, error: String(e) }
  }
}

export async function builderStatus() {
  try {
    const r = await fetch(`${BUILDER}/status`, { headers: { Authorization: `Bearer ${TOKEN}` } })
    return await r.json()
  } catch (e) {
    return { state: 'unreachable', error: String(e) }
  }
}
