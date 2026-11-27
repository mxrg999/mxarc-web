import type { CollectionConfig } from 'payload'
import { slugField, tagsField } from './fields'

// Blog posts. Drafts stay private; only published posts are built into the site.
export const Posts: CollectionConfig = {
  slug: 'posts',
  access: { read: () => true },
  admin: { group: 'Content', useAsTitle: 'title', defaultColumns: ['title', 'publishedAt', '_status'] },
  versions: { drafts: true, maxPerDoc: 25 },
  defaultSort: '-publishedAt',
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'excerpt', type: 'textarea', admin: { description: 'One or two sentences for the list and link previews.' } },
    { name: 'cover', type: 'upload', relationTo: 'media' },
    { name: 'content', type: 'richText', required: true },
    slugField(),
    { name: 'publishedAt', type: 'date', admin: { position: 'sidebar', date: { pickerAppearance: 'dayOnly' } },
      hooks: { beforeChange: [({ value, siblingData }) => value || (siblingData._status === 'published' ? new Date().toISOString() : value)] } },
    tagsField(true),
  ],
}
