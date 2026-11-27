import { redirect } from 'next/navigation'

// The CMS has no public pages; the website is built separately (Astro) and served by Cloudflare.
export default function Home() {
  redirect('/admin')
}
