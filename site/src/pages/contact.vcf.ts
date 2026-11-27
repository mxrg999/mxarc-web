import { profile } from '../lib/data'

// vCard for "Save my contact" (NFC cards, contact section).
const esc = (s: string) => String(s || '').replace(/[\;,]/g, (c) => '\\' + c).replace(/\n/g, '\\n')
export function GET({ site }: { site: URL }) {
  const [given, ...rest] = (profile.name || '').split(' ')
  const lines = [
    'BEGIN:VCARD', 'VERSION:3.0',
    `N:${esc(rest.join(' '))};${esc(given)};;;`, `FN:${esc(profile.name)}`,
    `ORG:${esc(profile.siteTitle)}`, `TITLE:${esc(profile.headline.replace(/\.$/, ''))}`,
    profile.email && `EMAIL;TYPE=INTERNET:${profile.email}`,
    `URL:${site.origin}`,
    ...profile.links.map((l: any) => `URL;TYPE=${esc(l.label)}:${l.url}`),
    profile.location && `ADR;TYPE=WORK:;;;${esc(profile.location.split(',')[0])};;;${esc((profile.location.split(',')[1] || '').trim())}`,
    'END:VCARD',
  ].filter(Boolean)
  return new Response(lines.join('\r\n') + '\r\n', { headers: { 'Content-Type': 'text/vcard; charset=utf-8' } })
}
