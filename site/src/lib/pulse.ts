import fs from 'node:fs'

// Sanitized Andromeda heartbeat, fetched by the builder from the gateway (see builder.mjs → cleanPulse).
// Local dev / no file: a plausible sample so the page still renders.
const sample = {
  at: Math.floor(Date.now() / 3600e3) * 3600, online: true, orbits: 9, flow: 3, shield: 16200, shield_pct: 13,
  memory_tb: 11, snapshots: 40, backup_ok: true, mind: { awake: true, minds: 2 },
  stars: [{ kind: 'compute', name: 'Orion', on: true, load: 0.1 }, { kind: 'compute', name: 'Vega', on: true, load: 0 }, { kind: 'compute', name: 'Atlas', on: true, load: 0.1 }],
}
const f = process.env.PULSE_FILE
export const pulse = f && fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : sample
