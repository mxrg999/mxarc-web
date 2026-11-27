import type { CollectionConfig } from 'payload'

// CV timeline: jobs, education, other.
export const Experience: CollectionConfig = {
  slug: 'experience',
  labels: { singular: 'Experience', plural: 'Experience' },
  access: { read: () => true },
  admin: { group: 'CV', useAsTitle: 'role', defaultColumns: ['role', 'organization', 'start', 'end', 'kind'] },
  defaultSort: '-start',
  fields: [
    { type: 'row', fields: [
      { name: 'role', type: 'text', required: true, admin: { description: 'Job title, degree or role.' } },
      { name: 'organization', type: 'text', required: true },
    ] },
    { type: 'row', fields: [
      { name: 'kind', type: 'select', defaultValue: 'work', options: [
        { label: 'Work', value: 'work' }, { label: 'Education', value: 'education' }, { label: 'Other', value: 'other' }] },
      { name: 'start', type: 'date', required: true, admin: { date: { pickerAppearance: 'monthOnly', displayFormat: 'MMM yyyy' } } },
      { name: 'end', type: 'date', admin: { description: 'Empty = ongoing.', date: { pickerAppearance: 'monthOnly', displayFormat: 'MMM yyyy' } } },
    ] },
    { name: 'location', type: 'text' },
    { name: 'description', type: 'textarea' },
    { name: 'url', type: 'text', admin: { description: 'Optional link to the organization.' } },
  ],
}
