// Everything knitted outside the landing page: full-width charts, dyed objects, still images for print.
import { useEffect, useRef, useState } from 'preact/hooks'
import type { ComponentChildren } from 'preact'
import { Cloth, dye, css, type RGB } from './cloth.ts'
import { SHAPES } from './shapes.ts'
import { useStore } from './store.ts'
const DAY = { ground: '#dde5ea', wool: [201, 211, 219] as RGB, shade: [181, 194, 208] as RGB, deep: [170, 186, 205] as RGB, idle: [128, 145, 166] as RGB }, EVE = { ground: '#161a24', wool: [52, 60, 78] as RGB, shade: [66, 76, 98] as RGB, deep: [40, 50, 76] as RGB, idle: [104, 116, 142] as RGB }
export const useWool = () => useStore().theme === 'evening' ? EVE : DAY
/** Chance of a reaction as a dye: indigo when it probably bites, madder when it probably does not. */
export const chanceDye = (p: number): RGB => p >= .5 ? dye(-(p - .5) * 24, 0) : dye((.5 - p) * 17, 0)

/** A flat piece of cloth. `at` colors each stitch; it repaints when `dep` changes. */
export function Knit({ cols, rows, at, dep, ms = 700, class: k = '', children, style }: { cols: number; rows: number; at: (c: number, r: number) => RGB; dep: unknown; ms?: number; class?: string; children?: ComponentChildren; style?: Record<string, string | number> }) {
  const cv = useRef<HTMLCanvasElement>(null), cl = useRef<Cloth | null>(null), w = useWool(), first = useRef(true)
  useEffect(() => { const c = new Cloth(cv.current!, w.ground, true); cl.current = c; first.current = true; return () => c.destroy() }, [w])
  useEffect(() => { cl.current?.paint(cols, rows, at, first.current ? 0 : ms, 0); first.current = false }, [w, cols, rows, dep])
  return <div class={`knit ${k}`} style={style}><canvas ref={cv} aria-hidden="true" />{children}</div>
}

let still: Cloth | null | undefined
const cache = new Map<string, string>()
/** A picture of cloth, for masks and for paper. Empty string when WebGL is missing; callers fall back to flat color. */
export function knitImage(key: string, w: number, h: number, cols: number, rows: number, at: (c: number, r: number) => RGB): string {
  let u = cache.get(key); if (u !== undefined) return u
  if (still === undefined) { const c = new Cloth(document.createElement('canvas'), '#dde5ea', true, [w, h]); still = c.ok ? c : null }
  u = still ? still.snapshot(w, h, cols, rows, at) : ''; if (cache.size > 160) cache.clear(); cache.set(key, u); return u
}
const step = (c: RGB): RGB => c.map(x => Math.round(x / 6) * 6) as RGB
export const swatch = (c: RGB): string => { const q = step(c); return knitImage('s' + q.join(), 240, 240, 17, 21, () => q) }
let uid = 0
/** An object knitted in the color of what it does to a fingertip. */
export function Knitted({ shape, color, class: k = '' }: { shape: string; color: RGB; class?: string }) {
  const id = useRef('m' + ++uid).current, night = useStore().theme === 'evening', lift = Math.max(0, 118 - color[2]) / 118, img = swatch(color = night && color[2] > color[0] ? color.map((v, i) => v + ([134, 158, 214][i] - v) * (.18 + .5 * lift)) as RGB : color)
  return <svg viewBox="0 0 48 48" class={`knitted ${k}`} aria-hidden="true"><mask id={id}><g fill="#fff" style={{ color: "#fff" }} dangerouslySetInnerHTML={{ __html: SHAPES[shape] ?? SHAPES.own }} /></mask><g mask={`url(#${id})`}><rect width="48" height="48" fill={css(color)} />{img ? <image href={img} width="48" height="48" preserveAspectRatio="none" /> : null}</g></svg>
}
export const Icon = ({ shape, size = 24 }: { shape: string; size?: number }) => <svg viewBox="0 0 48 48" width={size} height={size} class="ic" aria-hidden="true" fill="currentColor" dangerouslySetInnerHTML={{ __html: SHAPES[shape] ?? SHAPES.own }} />

export interface Bar { key: string; name: string; to: number }
/** Stitches hang from skin temperature down to the coldest the fingertip gets. What passes the line turns indigo. */
export function HangChart({ bars, line, hi = 32, lo, height, label, foot, hot, onHot, unit, side }: { bars: Bar[]; line: { lo: number; mid: number; hi: number }; hi?: number; lo: number; height: number; label: string; foot?: (i: number) => ComponentChildren; hot?: string | null; onHot?: (k: string | null) => void; unit: (c: number) => string; side?: ComponentChildren }) {
  const box = useRef<HTMLDivElement>(null), [w, setW] = useState(0), wool = useWool()
  useEffect(() => { const o = new ResizeObserver(e => { const n = Math.round(e[0].contentRect.width); if (n) setW(n) }); o.observe(box.current!); return () => o.disconnect() }, [])
  const n = Math.max(1, bars.length), k = Math.max(1, Math.round((w || 1200) / n / 12)), cols = n * k, rows = Math.max(12, Math.round(height / ((w || 1200) / cols) / .84)), y = (t: number) => (hi - t) / (hi - lo) * 100
  const at = (c: number, r: number): RGB => { const b = bars[Math.min(n - 1, Math.floor(c / k))], t = hi - (r + .5) / rows * (hi - lo), gap = k > 3 && c % k === k - 1; if (!gap && t >= b.to) return dye(t, line.mid); return t < line.mid ? (t > line.lo ? wool.shade : wool.deep) : t < line.hi ? wool.shade : wool.wool }
  const ticks = [5, 10, 15, 20, 25, 30].filter(t => t > lo && t < hi && Math.abs(t - line.mid) > 1.6)
  return <div class="hang"><div class="hang-axis" style={{ height: `${height}px` }} aria-hidden="true">{ticks.map(t => <span style={{ top: `${y(t)}%` }}>{unit(t)}</span>)}<b style={{ top: `${y(line.mid)}%` }}>{unit(line.mid)}</b></div>
    <div class="hang-main" ref={box}><Knit class="lead" cols={cols} rows={rows} at={at} dep={bars.map(b => b.to.toFixed(1)).join() + line.mid.toFixed(2) + lo} ms={900} style={{ height: `${height}px` }}>
      <div class="hang-line" style={{ top: `${y(line.mid)}%` }} /><div class="hang-hits" role="img" aria-label={label} onPointerLeave={() => onHot?.(null)}>{bars.map(b => <i class={hot === b.key ? 'hot' : ''} onPointerEnter={() => onHot?.(b.key)} onClick={() => onHot?.(b.key)} />)}</div></Knit>
      {foot ? <div class="hang-foot" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>{bars.map((_, i) => foot(i))}</div> : null}</div>{side}</div>
}
