import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Posts } from './collections/Posts'
import { Projects } from './collections/Projects'
import { Experience } from './collections/Experience'
import { Profile } from './globals/Profile'
import { sitePlugin } from './site/plugin'
import { migrations } from './migrations'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  serverURL: process.env.SERVER_URL || '',
  admin: {
    user: Users.slug,
    meta: { titleSuffix: ' · mxarc.com CMS' },
    components: { beforeDashboard: ['/components/SiteStatus'] },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Posts, Projects, Experience, Media, Users],
  globals: [Profile],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
    // Schema changes: run `npx payload migrate:create <name>` after editing collections, commit the file;
    // production runs pending migrations on start.
    prodMigrations: migrations,
  }),
  sharp,
  plugins: [sitePlugin],
  telemetry: false,
})
