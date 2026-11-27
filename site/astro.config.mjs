import { defineConfig } from 'astro/config'
import sitemap from '@astrojs/sitemap'

export default defineConfig({
  site: process.env.SITE_URL || 'https://mxarc.com',
  integrations: [sitemap({ filter: (p) => !p.includes('/andromeda') })],   // unlisted pages stay out of the sitemap
  build: { format: 'directory' },
  trailingSlash: 'ignore',
})
