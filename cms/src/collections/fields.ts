import type { Field } from 'payload'

// URL-friendly id, filled from the title when left empty.
export const slugField = (from = 'title'): Field => ({
  name: 'slug',
  type: 'text',
  index: true,
  unique: true,
  admin: { position: 'sidebar', description: 'Part of the URL. Filled from the title if empty.' },
  hooks: {
    beforeValidate: [
      ({ value, data }) =>
        value ||
        String(data?.[from] || '')
          .toLowerCase()
          .normalize('NFKD')
          .replace(/[̀-ͯ]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, ''),
    ],
  },
})

export const linksField: Field = {
  name: 'links',
  type: 'array',
  labels: { singular: 'Link', plural: 'Links' },
  fields: [
    { name: 'label', type: 'text', required: true },
    { name: 'url', type: 'text', required: true },
  ],
}

export const tagsField = (sidebar = false): Field => ({
  name: 'tags',
  type: 'text',
  hasMany: true,
  admin: { description: 'Type a tag and press Enter.', ...(sidebar ? { position: 'sidebar' as const } : {}) },
})
