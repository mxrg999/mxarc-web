import fs from 'node:fs'
import path from 'node:path'

// Content comes from the CMS export (CONTENT_FILE, written by Payload on every publish).
// Without it (local dev) the sample file is used.
const file = process.env.CONTENT_FILE || path.resolve(process.cwd(), 'src/content.sample.json')
export const data = JSON.parse(fs.readFileSync(file, 'utf8'))
export const profile = data.profile
export const posts = data.posts as any[]
export const projects = data.projects as any[]
export const experience = (data.experience as any[]).slice().sort((a, b) => +new Date(b.start) - +new Date(a.start))

export function img(m: any, size?: 'thumb' | 'card' | 'hero') {
  if (!m) return null
  const s = size && m.sizes?.[size]
  return { src: `/media/${s ? s.filename : m.filename}`, width: s?.width || m.width, height: s?.height || m.height, alt: m.alt || '' }
}

export const fmtDate = (d: string) =>
  new Date(d).toLocaleDateString('en-GB', { year: 'numeric', month: 'short', day: 'numeric' })
export const fmtMonth = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString('en-GB', { year: 'numeric', month: 'short' }) : 'now'
