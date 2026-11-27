import type { Config, Endpoint } from 'payload'
import { builderStatus, runBuild, scheduleBuild } from './trigger'

// Wires the site build into Payload: hooks on every content collection/global, and two admin endpoints.
const CONTENT = ['posts', 'projects', 'experience', 'media']

const endpoints: Endpoint[] = [
  {
    path: '/site/rebuild',
    method: 'post',
    handler: async (req) => {
      if (!req.user) return Response.json({ error: 'login required' }, { status: 401 })
      return Response.json(await runBuild(req.payload))
    },
  },
  {
    path: '/site/status',
    method: 'get',
    handler: async (req) => {
      if (!req.user) return Response.json({ error: 'login required' }, { status: 401 })
      return Response.json(await builderStatus())
    },
  },
]

// Internal: load profile/experience from a JSON file (used to seed content written with Claude).
// Only with the build token (lives in /opt/web/.env, not exposed outside the CT).
endpoints.push({
  path: '/site/seed',
  method: 'post',
  handler: async (req) => {
    if (!process.env.BUILD_TOKEN || req.headers.get('authorization') !== `Bearer ${process.env.BUILD_TOKEN}`)
      return Response.json({ error: 'unauthorized' }, { status: 401 })
    const body: any = await req.json?.()
    const out: Record<string, unknown> = {}
    if (body?.profile) {
      await req.payload.updateGlobal({ slug: 'profile', data: body.profile })
      out.profile = 'updated'
    }
    if (Array.isArray(body?.experience)) {
      await req.payload.delete({ collection: 'experience', where: { id: { exists: true } } })
      for (const e of body.experience) await req.payload.create({ collection: 'experience', data: e })
      out.experience = body.experience.length
    }
    return Response.json({ ok: true, ...out })
  },
})

export const sitePlugin = (config: Config): Config => {
  const hook = ({ req }: any) => scheduleBuild(req.payload)
  for (const c of config.collections || []) {
    if (!CONTENT.includes(c.slug)) continue
    c.hooks = { ...c.hooks, afterChange: [...(c.hooks?.afterChange || []), hook], afterDelete: [...(c.hooks?.afterDelete || []), hook] }
  }
  for (const g of config.globals || []) {
    g.hooks = { ...g.hooks, afterChange: [...(g.hooks?.afterChange || []), hook] }
  }
  config.endpoints = [...(config.endpoints || []), ...endpoints]
  return config
}
