import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { get } from './store.ts'
import type { Level } from './engine/home.ts'
import { Knitted } from './knit.tsx'
import { dye } from './cloth.ts'

export const toUnit = (c: number, u = get().unit): number => u === 'F' ? c * 9 / 5 + 32 : c
export const fromUnit = (x: number, u = get().unit): number => u === 'F' ? (x - 32) * 5 / 9 : x
export const deg = (c: number, u = get().unit): string => `${Math.round(toUnit(c, u))}°`.replace('-', '−')
export const degU = (c: number, u = get().unit): string => `${Math.round(toUnit(c, u))}\u00a0°${u}`.replace('-', '−')
/** A difference between two temperatures, not a temperature. */
export const gap = (c: number, u = get().unit): string => `${(u === 'F' ? c * 1.8 : c).toFixed(1)}\u00a0°${u}`
/** Fix texts carry {t:32} for temperatures and {foam} for a thickness, so they read right in either unit. */
export const words = (t: string, u = get().unit): string => t.replace(/\{t:(\d+)\}/g, (_, c) => deg(Number(c), u)).replace('{foam}', u === 'F' ? 'about an eighth of an inch' : '2 to 3 mm')
export const dayName = (d: Date): string => d.toLocaleDateString(undefined, { weekday: 'short' })
export const dateName = (d: Date): string => d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
export const plural = (n: number, one: string, many = one + 's'): string => `${n} ${n === 1 ? one : many}`
export const LEVEL_WORD: Record<Level, string> = { fine: 'Likely fine', maybe: 'Could bite', bites: 'Likely to bite' }
export const hhmm = (min: number): string => { const m = Math.round(min); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` }

export function useHash(): string[] {
  const read = () => (location.hash.replace(/^#\/?/, '') || '').split('/'); const [h, s] = useState(read)
  useEffect(() => { const calm = matchMedia('(prefers-reduced-motion: reduce)'), f = () => { const go = () => { s(read()); scrollTo(0, 0) }, d = document as any; if (d.startViewTransition && !calm.matches && document.visibilityState === 'visible') { const t = d.startViewTransition(async () => { go(); await new Promise(r => setTimeout(r, 30)) }); for (const q of [t.ready, t.finished, t.updateCallbackDone]) q.catch(() => { /* a newer page change took over */ }) } else go() }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, []); return h
}
export const go = (p: string): void => { location.hash = '#/' + p }

/** Triangle down = below the line, bar = near it, triangle up = above. Shape and word always travel with the colour. */
export function Mark({ level, word = true }: { level: Level; word?: boolean }) {
  return <span class={`mark ${level}`}><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">{level === 'bites' ? <path d="M0 1h12L6 11z" /> : level === 'maybe' ? <path d="M0 4h12v4H0z" /> : <path d="M0 11h12L6 1z" />}</svg>{word ? LEVEL_WORD[level] : <span class="sr">{LEVEL_WORD[level]}</span>}</span>
}
export function useWidth<T extends HTMLElement>(start = 800): [{ current: T | null }, number] {
  const r = useRef<T>(null), [w, s] = useState(start)
  useEffect(() => { if (!r.current) return; const o = new ResizeObserver(e => { const n = Math.round(e[0].contentRect.width); if (n > 0) s(n) }); o.observe(r.current); return () => o.disconnect() }, []); return [r, w]
}
/** Counts from the previous value to the new one, only when the value actually changes. */
export function useTween(v: number, ms = 600): number {
  const [x, s] = useState(v), from = useRef(v)
  useEffect(() => { if (from.current === v) return; if (matchMedia('(prefers-reduced-motion: reduce)').matches) { from.current = v; s(v); return }
    const a = from.current, t0 = performance.now(); let raf = 0; const f = (n: number) => { const k = Math.min(1, (n - t0) / ms), e = 1 - (1 - k) ** 3; from.current = a + (v - a) * e; s(from.current); if (k < 1) raf = requestAnimationFrame(f); else from.current = v }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf) }, [v]); return x
}
export function Num({ label, value, onChange, min, max, step = 1, suffix }: { label: string; value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number; suffix?: string }) {
  return <label class="field"><span>{label}</span><span class="numwrap"><input type="number" inputMode="decimal" value={value} min={min} max={max} step={step} onChange={e => { const n = Number(e.currentTarget.value); if (Number.isFinite(n)) onChange(Math.min(max ?? n, Math.max(min ?? n, n))); else e.currentTarget.value = String(value) }} />{suffix ? <i>{suffix}</i> : null}</span></label>
}
export function Pick<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return <label class="field"><span>{label}</span><select value={value} onChange={e => onChange(e.currentTarget.value as T)}>{options.map(([v, n]) => <option value={v} selected={v === value}>{n}</option>)}</select></label>
}
export function Choice<T extends string>({ label, name, value, options, onChange }: { label: string; name: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return <fieldset class="choice"><legend>{label}</legend><div>{options.map(([v, n]) => <label><input type="radio" name={name} checked={v === value} onChange={() => onChange(v)} /><span>{n}</span></label>)}</div></fieldset>
}
export function Head({ title, children }: { title: ComponentChildren; children?: ComponentChildren }) { return <header class="head"><h1>{title}</h1>{children ? <div class="lede">{children}</div> : null}</header> }
export const Src = ({ href, children }: { href: string; children: ComponentChildren }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>
/** A real screen for the moments when there is nothing to show. */
export function Empty({ title, shape, children }: { title: string; shape: string; children?: ComponentChildren }) { return <section class="empty"><div><h1>{title}</h1>{children}</div><Knitted shape={shape} color={dye(29, 21)} /></section> }
export function useMedia(q: string): boolean { const [m, s] = useState(() => matchMedia(q).matches); useEffect(() => { const x = matchMedia(q), f = () => s(x.matches); x.addEventListener('change', f); return () => x.removeEventListener('change', f) }, [q]); return m }
export function download(name: string, text: string, type: string) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000) }
