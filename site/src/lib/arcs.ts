// The "arcs" visual: every experience entry is an arc from its start to its end (or now) on a time axis.
// Built at build time as plain SVG; no JavaScript needed.
export type Arc = { id: string; label: string; org: string; kind: string; start: Date; end: Date | null }

const W = 1000, BASE = 230, TOP = 18, PAD = 24

// Half a sine period as an SVG path (polyline, 40 segments).
const sine = (x1: number, x2: number, h: number) =>
  Array.from({ length: 41 }, (_, i) => `${i ? 'L' : 'M'}${(x1 + (x2 - x1) * i / 40).toFixed(1)} ${(BASE - h * Math.sin(Math.PI * i / 40)).toFixed(1)}`).join(' ')

export function arcsSvg(items: Arc[]) {
  if (!items.length) return null
  const now = new Date()
  const t0 = new Date(Math.min(...items.map((a) => a.start.getTime())))
  t0.setMonth(0, 1)
  const span = now.getTime() - t0.getTime()
  const x = (d: Date) => PAD + ((d.getTime() - t0.getTime()) / span) * (W - 2 * PAD)
  const longest = Math.max(...items.map((a) => (a.end || now).getTime() - a.start.getTime()))
  const arcs = items
    .map((a) => {
      const x1 = x(a.start), x2 = Math.max(x(a.end || now), x1 + 6)
      const dur = (a.end || now).getTime() - a.start.getTime()
      const h = 40 + (BASE - TOP - 40) * Math.sqrt(dur / longest)   // longer chapters reach higher
      const mid = (x1 + x2) / 2
      return { ...a, x1, x2, h, d: sine(x1, x2, h), mid, ongoing: !a.end }
    })
    .sort((a, b) => b.h - a.h)                                       // big arcs behind small ones
  const years: { x: number; y: number }[] = []
  for (let y = t0.getFullYear(); y <= now.getFullYear(); y++) years.push({ x: x(new Date(y, 0, 1)), y })
  return { W, BASE, arcs, years, nowX: x(now) }
}
