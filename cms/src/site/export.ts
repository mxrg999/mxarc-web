import type { Payload } from 'payload'
import { convertLexicalToHTML } from '@payloadcms/richtext-lexical/html'
import fs from 'fs/promises'
import path from 'path'

// Snapshot of everything the public site needs: published content only, rich text as HTML,
// media referenced by filename (the builder reads files from the shared media volume).
const EXPORT_DIR = process.env.EXPORT_DIR || 'export'

const html = (data: any) =>
  data?.root
    ? convertLexicalToHTML({ data, disableContainer: true }).replaceAll('/api/media/file/', '/media/')
    : ''

const media = (m: any) =>
  m && typeof m === 'object'
    ? {
        filename: m.filename,
        alt: m.alt || '',
        caption: m.caption || '',
        width: m.width,
        height: m.height,
        mimeType: m.mimeType,
        sizes: Object.fromEntries(
          Object.entries(m.sizes || {})
            .filter(([, s]: any) => s?.filename)
            .map(([k, s]: any) => [k, { filename: s.filename, width: s.width, height: s.height }]),
        ),
      }
    : null

export async function exportSite(payload: Payload) {
  const published = { _status: { equals: 'published' } } as const
  const [profile, posts, projects, experience] = await Promise.all([
    payload.findGlobal({ slug: 'profile', depth: 2 }),
    payload.find({ collection: 'posts', where: published, depth: 2, limit: 1000, sort: '-publishedAt', draft: false }),
    payload.find({ collection: 'projects', where: published, depth: 2, limit: 200, sort: 'order', draft: false }),
    payload.find({ collection: 'experience', depth: 1, limit: 200, sort: '-start' }),
  ])
  const p: any = profile
  const data = {
    exportedAt: new Date().toISOString(),
    profile: {
      name: p.name || '',
      headline: p.headline || '',
      intro: p.intro || '',
      photo: media(p.photo),
      location: p.location || '',
      email: p.email || '',
      availability: p.availability || '',
      links: p.links || [],
      services: p.services || [],
      aboutHtml: html(p.about),
      skills: (p.skills || []).map((s: any) => ({ group: s.group, items: s.items || [] })),
      siteTitle: p.siteTitle || 'MXARC',
      siteDescription: p.siteDescription || '',
      accent: p.accent || '#4f46e5',
    },
    posts: posts.docs.map((d: any) => ({
      title: d.title, slug: d.slug, excerpt: d.excerpt || '', cover: media(d.cover),
      html: html(d.content), publishedAt: d.publishedAt || d.createdAt, updatedAt: d.updatedAt, tags: d.tags || [],
    })),
    projects: projects.docs.map((d: any) => ({
      title: d.title, slug: d.slug, role: d.role || '', period: d.period || '', summary: d.summary || '',
      cover: media(d.cover), html: html(d.content), tags: d.tags || [], links: d.links || [],
      featured: !!d.featured, order: d.order ?? 10,
    })),
    experience: experience.docs.map((d: any) => ({
      role: d.role, organization: d.organization, kind: d.kind, start: d.start, end: d.end || null,
      location: d.location || '', description: d.description || '', url: d.url || '',
    })),
  }
  await fs.mkdir(EXPORT_DIR, { recursive: true })
  const tmp = path.join(EXPORT_DIR, 'content.json.tmp')
  await fs.writeFile(tmp, JSON.stringify(data, null, 2))
  await fs.rename(tmp, path.join(EXPORT_DIR, 'content.json'))
  return { posts: data.posts.length, projects: data.projects.length, experience: data.experience.length }
}
