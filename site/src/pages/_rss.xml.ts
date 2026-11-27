import rss from '@astrojs/rss'
import { posts, profile } from '../lib/data'

export function GET(context: { site: URL }) {
  return rss({
    title: `${profile.siteTitle} blog`,
    description: profile.siteDescription || profile.headline,
    site: context.site,
    items: posts.map((p) => ({ title: p.title, description: p.excerpt, pubDate: new Date(p.publishedAt), link: `/blog/${p.slug}/` })),
  })
}
