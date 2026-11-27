'use client'
import React, { useEffect, useState } from 'react'

// Dashboard card: last site build, and a button to rebuild now.
export default function SiteStatus() {
  const [s, setS] = useState<any>(null)
  const [busy, setBusy] = useState(false)
  const load = () => fetch('/api/site/status', { credentials: 'include' }).then((r) => r.json()).then(setS).catch(() => setS(null))
  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t) }, [])
  const rebuild = async () => { setBusy(true); await fetch('/api/site/rebuild', { method: 'POST', credentials: 'include' }); setBusy(false); load() }
  const when = (t?: string) => (t ? new Date(t).toLocaleString() : '–')
  return (
    <div style={{ border: '1px solid var(--theme-elevation-150)', borderRadius: 8, padding: '14px 18px', marginBottom: 24 }}>
      <strong>mxarc.com</strong>{' '}
      <span style={{ opacity: 0.7 }}>
        · build: {s?.state ?? '…'} · last OK {when(s?.lastOk)} · deploy: {s?.deploy ?? '–'}
      </span>
      {s?.previewUrl && (<> · <a href={s.previewUrl} target="_blank" rel="noreferrer">preview</a></>)}
      {s?.liveUrl && (<> · <a href={s.liveUrl} target="_blank" rel="noreferrer">live</a></>)}
      <button type="button" onClick={rebuild} disabled={busy} style={{ marginLeft: 12 }} className="btn btn--style-secondary btn--size-small">
        {busy ? 'Building…' : 'Rebuild site now'}
      </button>
      {s?.error && <div style={{ color: 'var(--theme-error-500)', marginTop: 6 }}>{s.error}</div>}
      <div style={{ opacity: 0.6, fontSize: 12, marginTop: 6 }}>Publishing a post, project or the profile rebuilds the site automatically (~30 s).</div>
    </div>
  )
}
