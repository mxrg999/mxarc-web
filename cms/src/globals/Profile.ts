import type { GlobalConfig } from 'payload'
import { linksField } from '../collections/fields'

// Everything about you that appears once: hero, about, skills, contact, site metadata.
export const Profile: GlobalConfig = {
  slug: 'profile',
  access: { read: () => true },
  admin: { group: 'CV' },
  fields: [
    { type: 'tabs', tabs: [
      { label: 'Intro', fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'headline', type: 'text', required: true, admin: { description: 'One line: what you do.' } },
        { name: 'intro', type: 'textarea', admin: { description: 'Two or three sentences under the headline.' } },
        { name: 'photo', type: 'upload', relationTo: 'media' },
        { type: 'row', fields: [
          { name: 'location', type: 'text' },
          { name: 'email', type: 'email' },
        ] },
        { name: 'availability', type: 'text', admin: { description: 'Optional badge, e.g. "Open for projects from March".' } },
        linksField,
      ] },
      { label: 'What I do', fields: [
        { name: 'services', type: 'array', labels: { singular: 'Item', plural: 'Items' }, fields: [
          { name: 'title', type: 'text', required: true },
          { name: 'text', type: 'textarea' },
        ] },
      ] },
      { label: 'About', fields: [{ name: 'about', type: 'richText' }] },
      { label: 'Skills', fields: [
        { name: 'skills', type: 'array', labels: { singular: 'Group', plural: 'Groups' }, fields: [
          { name: 'group', type: 'text', required: true },
          { name: 'items', type: 'text', hasMany: true },
        ] },
      ] },
      { label: 'Site', fields: [
        { name: 'siteTitle', type: 'text', defaultValue: 'MXARC' },
        { name: 'siteDescription', type: 'textarea' },
        { name: 'accent', type: 'text', defaultValue: '#4f46e5', admin: { description: 'Accent colour (hex).' } },
      ] },
    ] },
  ],
}
