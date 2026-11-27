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
