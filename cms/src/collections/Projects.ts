import type { CollectionConfig } from 'payload'
import { linksField, slugField, tagsField } from './fields'

// "Selected work": short story on the front page, optional full page.
export const Projects: CollectionConfig = {
  slug: 'projects',
  access: { read: () => true },
  admin: { group: 'CV', useAsTitle: 'title', defaultColumns: ['title', 'period', 'featured', 'order', '_status'] },
  versions: { drafts: true, maxPerDoc: 10 },
  defaultSort: 'order',
  fields: [
    { name: 'title', type: 'text', required: true },
    { type: 'row', fields: [
      { name: 'role', type: 'text', admin: { description: 'Your role, e.g. "Architect & builder".' } },
      { name: 'period', type: 'text', admin: { description: 'e.g. "2024 – now".' } },
    ] },
    { name: 'summary', type: 'textarea', required: true, admin: { description: 'Problem → what you built → result, in 2-3 sentences.' } },
    { name: 'cover', type: 'upload', relationTo: 'media' },
    { name: 'content', type: 'richText', admin: { description: 'Optional: if filled, the project gets its own page.' } },
    tagsField(),
    linksField,
    slugField(),
    { name: 'featured', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar', description: 'Show on the front page.' } },
    { name: 'order', type: 'number', defaultValue: 10, admin: { position: 'sidebar', description: 'Lower = earlier.' } },
  ],
}
