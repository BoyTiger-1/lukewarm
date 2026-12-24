// The house you walk through: the drawn world, the labels hanging on things, the finger that cools.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { Anchor, View, World } from './world/scene.ts'
import type { Zone } from './world/rooms.ts'
import { anchorOf, frostOf, standing, zoneOf, type Route } from './place.ts'
import { derive, sampleState, T0, useStore, type Derived, type State } from './store.ts'
import { typicalCurve, tempOf, LIBRARY, type Assessed, type Touch } from './engine/home.ts'
import { bandAt } from './engine/line.ts'
import { deg, degU, go, Icon, useMedia } from './ui.tsx'
import { css, dayColor, feel, fingerprint } from './art.ts'
import { shapeFor } from './shapes.ts'

let world: World | null = null, starting = false; const waiting = new Set<(w: World) => void>()
export const withWorld = (f: (w: World) => void) => { if (world) f(world); else waiting.add(f) }
/** The person whose house it is; before anyone has set up, a made-up one. */
export function useHome(): { s: State; d: Derived; mine: boolean } { const s = useStore(), demo = useMemo(() => sampleState(s.unit), [s.unit]), use = s.ready ? s : demo; return { s: use, d: derive(use), mine: s.ready } }

const PIECE: Record<string, string> = { 'sleeve-rail': 'sleeve-rail' }
const PLACES: Record<string, [Zone, string, string][]> = {
  kitchen: [['kitchen', 'calendar', 'when'], ['kitchen', 'kettle', 'drinks']], living: [['living', 'blanket', 'blanket'], ['living', 'notebook', 'notebook']], hall: [['hall', 'basket', 'ready'], ['hall', 'notices', 'tags']], out: [['out', 'path', 'trip']], bath: [], porch: []
}
export const SPOT_WORD: Record<string, string> = { when: 'When can I?', drinks: 'Warm a drink', blanket: 'My treatment', notebook: 'Notebook', ready: 'Get ready', tags: 'Print tags', trip: 'Plan a trip' }

export function House({ r, felt, onFelt }: { r: Route; felt?: Record<string, number>; onFelt?: (id: string) => void }) {
  const { s, d } = useHome(), cv = useRef<HTMLCanvasElement>(null), tags = useRef<HTMLDivElement>(null), [up, setUp] = useState(false), [hot, setHot] = useState<string | null>(null), [hold, setHold] = useState<{ t: Touch; x: number; y: number } | null>(null), [fails, setFails] = useState(false), phone = useMedia('(max-width: 820px)'), open = !!r.sheet && !['porch', 'checkin'].includes(r.sheet), wide = ['blanket', 'trip', 'evidence', 'team', 'tags', 'things'].includes(r.sheet)
  const here = useMemo(() => r.view === 'porch' ? s.touches.filter(t => t.id === 'front-door' || t.id === 'rail') : s.touches.filter(t => zoneOf(t) === r.view), [s, r.view]), list = here.map(t => ({ t, a: standing(s, d, d.list.find(x => x.touch.id === t.id)!), key: anchorOf(s, t) })).filter(x => x.a), spots = open || r.sheet === 'checkin' ? [] : PLACES[r.view] ?? []
  useEffect(() => { // the drawing engine is a separate file, so words are on screen before it arrives
    if (starting) return; starting = true; let dead = false
    import('./world/scene.ts').then(async m => { const w = new m.World(cv.current!); if (!w.ok) { setFails(true); return } world = w; (window as any).__world = w; w.go(r.view, null, true); await w.load(r.view === 'porch' ? 'out' : r.view as Zone); if (r.view === 'porch') await w.load('hall'); if (dead) return; waiting.forEach(f => f(w)); waiting.clear(); w.go(r.view, r.focus, true); setUp(true); w.loadAll('hall') }).catch(() => setFails(true)); return () => { dead = true }
  }, [])
  useEffect(() => { withWorld(w => w.go(r.view, r.focus)) }, [r.view, r.focus, up])
  useEffect(() => { withWorld(w => { if (phone) w.cover(0, open ? .6 : r.sheet === 'checkin' ? .5 : r.sheet === 'porch' ? .42 : .34); else w.cover(open ? wide ? .62 : .5 : 0, open ? 0 : r.sheet === 'porch' ? 0 : .13) }) }, [phone, open, wide, r.sheet, up])
  // frost and the things that keep it away
  useEffect(() => { withWorld(w => { const f: Record<string, number> = {}; for (const t of s.touches) { const a = d.list.find(x => x.touch.id === t.id), k = anchorOf(s, t); if (!a || !k) continue; const own = k.match(/^(own\d)-(.*)$/); if (own && own[2] !== r.view) continue; const id = own ? own[1] : k; f[id] = felt ? (felt[t.id] ? felt[t.id] === 2 ? 1 : .5 : 0) : frostOf(standing(s, d, a), d.band.mid) }
    const p: Record<string, boolean> = {}; for (const id of s.done) p[PIECE[id] ?? id] = true; for (const t of s.touches) { const k = anchorOf(s, t); if (k?.startsWith('own')) p[k] = true } w.state(f, p, s.done.includes('warm-tap') ? ['hand-wash', 'veg'] : []) }) }, [s, d, r.view, felt, up])
  useEffect(() => { withWorld(w => w.blanket(blanketImage(s, d))) }, [d, s.everyDays, s.totalCycles, up])
  useEffect(() => { withWorld(w => w.setHover(hot ? anchorOf(s, s.touches.find(t => t.id === hot) ?? { id: hot } as Touch) ?? hot : null)) }, [hot])
  useEffect(() => { setHot(null); setHold(null) }, [r.view, r.focus, r.sheet])
  // labels follow the things
  const live = useRef({ list, spots, line: d.band.mid, hot, open, felt }); live.current = { list, spots, line: d.band.mid, hot, open, felt }
  useEffect(() => { if (!up) return; let was = ''; const place = () => { const w = world!, box = tags.current; if (!box) return; const L = live.current, still = !w.moving && !L.open; box.classList.toggle('off', !still); if (!still) { was = ''; return }
      const keys = [...L.spots.map(x => x[1]), ...L.list.map(x => x.key ?? '')], at = w.spots(keys), sig = at.map(a => Math.round(a.x) + ',' + Math.round(a.y)).join() + L.hot + innerWidth + L.list.length + JSON.stringify(L.felt ?? 0) + L.line.toFixed(2); if (sig === was) return; was = sig; arrange(box, at, L.hot) }
    world!.onFrame = place; place(); world!.kick(1500); return () => { if (world) world.onFrame = null } }, [up])
  useEffect(() => { world?.kick(600) })
  // look around by dragging, hold to touch, click to open
  const drag = useRef({ x: 0, y: 0, on: false, moved: false, id: null as string | null, timer: 0, t0: 0 })
  const under = (e: PointerEvent) => { const b = cv.current!.getBoundingClientRect(), k = world?.pick(e.clientX - b.left, e.clientY - b.top, [...spots.map(x => x[1]), ...list.map(x => x.key).filter((x): x is string => !!x)]) ?? null; return k }
  const idOf = (k: string | null) => k === null ? null : list.find(x => x.key === k)?.t.id ?? spots.find(x => x[1] === k)?.[1] ?? null
  const down = (e: PointerEvent) => { if (open) return; const k = under(e), g = drag.current; g.x = e.clientX; g.y = e.clientY; g.on = true; g.moved = false; g.id = idOf(k); g.t0 = performance.now(); (e.currentTarget as Element).setPointerCapture?.(e.pointerId); const t = list.find(x => x.t.id === g.id); if (t && !felt) g.timer = window.setTimeout(() => { if (!g.moved) setHold({ t: t.t, x: e.clientX, y: e.clientY }) }, 260) }
  const move = (e: PointerEvent) => { const g = drag.current; if (open) return; if (g.on && !hold) { const dx = e.clientX - g.x; if (Math.abs(dx) > 6 || g.moved) { g.moved = true; clearTimeout(g.timer); world?.look(-dx / innerWidth * 1.5); g.x = e.clientX } } else if (!g.on && e.pointerType === 'mouse') setHot(idOf(under(e))) }
  const upFn = () => { const g = drag.current; clearTimeout(g.timer); if (g.on && !g.moved && !hold && g.id) { const sp = spots.find(x => x[1] === g.id); if (sp) go(sp[2]); else if (felt) onFelt?.(g.id); else if (r.view !== 'porch') go('thing/' + g.id) } g.on = false; if (hold) setHold(null) }
  const room = r.view === 'porch' ? null : r.view
  return <div class={`house ${up ? 'up' : ''} ${fails ? 'flat' : ''}`} style={{ '--poster': `url("${new URL(`rooms/${r.view}.webp`, document.baseURI).href}")` }}>
    <canvas ref={cv} aria-hidden="true" style={{ cursor: hot ? 'pointer' : 'grab' }} onPointerDown={down} onPointerMove={move} onPointerUp={upFn} onPointerCancel={() => { drag.current.on = false; clearTimeout(drag.current.timer); setHold(null) }} onPointerLeave={() => setHot(null)} onContextMenu={e => e.preventDefault()} />
    <div class="tags3" ref={tags} role="group" aria-label={room ? 'Things you can open here' : 'The front door'} hidden={open || fails}>
      {spots.map(([, id, to]) => <a class="spot" href={`#/${to}`} data-k={id} data-p="9" onPointerEnter={() => setHot(id)} onPointerLeave={() => setHot(null)}>{SPOT_WORD[to]}</a>)}
      {list.map(({ t, a }) => { const cold = a.contact < d.band.mid, f = felt?.[t.id]; return felt ? <button class={`tag3 ${f === undefined ? 'warm' : f ? 'cold f' + f : 'ok'}`} data-k={t.id} data-p={f === undefined ? 1 : 6} onClick={() => onFelt?.(t.id)} aria-label={`${t.name}: ${f === undefined ? 'not touched' : ['fine', 'prickled', 'hurt'][f]}`}><b>{f === undefined ? '+' : ['Fine', 'Prickled', 'Hurt'][f]}</b><span>{t.name}</span></button>
        : <a class={`tag3 ${cold ? 'cold' : a.level === 'maybe' ? 'near' : 'warm'}`} data-k={t.id} data-p={cold ? 3 + a.p : a.p} href={r.view === 'porch' ? '#/living' : `#/thing/${t.id}`} onClick={e => { if (r.view === 'porch') e.preventDefault() }} onPointerEnter={() => setHot(t.id)} onPointerLeave={() => setHot(null)} onFocus={() => setHot(t.id)} onBlur={() => setHot(null)} aria-label={`${t.name}, fingertip falls to ${degU(a.contact)}, ${cold ? 'below your line' : 'above your line'}`}><b>{deg(a.contact)}</b><span>{t.name}</span></a> })}
    </div>
    {hold ? <Hold t={hold.t} x={hold.x} y={hold.y} /> : null}
    {fails ? <p class="flatnote" role="status">This browser cannot draw the house, so each room shows as a picture with a list. Everything still works.</p> : null}
  </div>
}
/** Give each label the best free spot; the coldest things choose first, and a label with no room for its name keeps its number. */
function arrange(box: HTMLElement, at: Anchor[], hot: string | null) {
  const els = [...box.children] as HTMLElement[], W = box.clientWidth, H = box.clientHeight, used: number[][] = []; for (const q of document.querySelectorAll('[data-solid]')) { const b = q.getBoundingClientRect(); if (b.width) used.push([b.left - 6, b.top - 6, b.right + 6, b.bottom + 6]) }
  const clash = (r: number[]) => r[0] < 8 || r[1] < 8 || r[2] > W - 8 || r[3] > H - 8 || used.some(u => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] && r[3] > u[1])
  const order = els.map((e, i) => ({ e, a: at[i], p: Number(e.dataset.p) + (e.dataset.k === hot ? 20 : 0) })).filter(x => x.a).sort((a, b) => b.p - a.p)
  for (const { e, a } of order) { e.classList.remove('min', 'gone'); if (!a.on) { e.classList.add('gone'); continue } let done = false
    for (const small of e.classList.contains('tag3') ? [false, true] : [false]) { e.classList.toggle('min', small); const w = e.offsetWidth, h = e.offsetHeight; for (const [dx, dy] of [[0, -h / 2 - 16], [0, h / 2 + 16], [w / 2 + 18, 0], [-w / 2 - 18, 0], [w / 2 + 8, -h - 6], [-w / 2 - 8, -h - 6], [w / 2 + 8, h + 6], [-w / 2 - 8, h + 6], [0, -h * 1.5 - 24], [0, h * 1.5 + 24]]) { const x = a.x + dx - w / 2, y = a.y + dy - h / 2, r = [x - 3, y - 3, x + w + 3, y + h + 3]; if (clash(r)) continue; used.push(r); e.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; done = true; break } if (done) break }
    if (!done) e.classList.add('gone') }
}
/** The fingertip while something is held, in real time. */
function Hold({ t, x, y }: { t: Touch; x: number; y: number }) {
  const W = 250, H = 330, left = Math.max(12, Math.min(innerWidth - W - 12, x + (x > innerWidth / 2 ? -W - 40 : 40))), top = Math.max(12, Math.min(innerHeight - H - 12, y - H / 2)); return <div class="hold" style={{ left: `${left}px`, top: `${top}px` }} role="status"><Finger t={t} live /></div>
}
export function useHeld(t: Touch, on: boolean, cover = 'none', span?: number) {
  const { s, d } = useHome(), tObj = tempOf(t, s.climate), long = span ?? Math.max(10, t.seconds), c = useMemo(() => typicalCurve(t, tObj, T0[s.hands], cover, long), [t, tObj, s.hands, cover, long]), [now, setNow] = useState(0)
  useEffect(() => { if (!on) return; let raf = 0; const t0 = performance.now(), key = anchorOf(s, t), f = (n: number) => { const k = Math.min(long, (n - t0) / 1000); setNow(k); world?.touch(key, k / long); if (k < long) raf = requestAnimationFrame(f) }; raf = requestAnimationFrame(f); return () => { cancelAnimationFrame(raf); world?.touch(null) } }, [on, c]); return { now, temp: c.at(now), curve: c, long, line: d.band.mid, rest: T0[s.hands] }
}
function Finger({ t, live }: { t: Touch; live: boolean }) {
  const q = useHeld(t, live), cv = useRef<HTMLCanvasElement>(null); useEffect(() => { fingerprint(cv.current!, q.temp, q.rest, q.line, Math.min(1, q.now * 3)) }, [q.temp]); const under = q.temp < q.line
  return <><canvas ref={cv} /><p class={under ? 'under' : ''}><b>{deg(q.temp)}</b><span>{t.name}, {q.now.toFixed(1)} s<br />{under ? 'below the line: it bites' : 'still above the line'}</span></p></>
}
function blanketImage(s: State, d: Derived): HTMLCanvasElement { const c = document.createElement('canvas'), n = Math.min(14, s.everyDays), rows = Math.max(4, Math.min(12, s.totalCycles)); c.width = n * 4; c.height = rows * 4; const g = c.getContext('2d')!; for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const k = dayColor(bandAt(d.touch, 1 + Math.round(i * s.everyDays / n), r + 1).mid); g.fillStyle = '#ffe9c4'; g.fillRect(i * 4, (rows - 1 - r) * 4, 4, 4); g.fillStyle = css(k); g.fillRect(i * 4, (rows - 1 - r) * 4, 3.4, 3.4) } return c }

/** The glass thermometer: every thing in this room at the temperature it brings a fingertip to, against the line. */
export function Thermometer({ list, line, hot }: { list: { t: Touch; a: Assessed }[]; line: { lo: number; mid: number; hi: number }; hot?: string | null }) {
  const lo = 3, hi = 32, y = (t: number) => `${Math.max(0, Math.min(100, (hi - t) / (hi - lo) * 100))}%`, grad = Array.from({ length: 13 }, (_, i) => css(feel(hi - i / 12 * (hi - lo), line.mid))).join(',')
  return <figure class="thermo" data-solid aria-label={`Your line is ${degU(line.mid)}, likely between ${deg(line.lo)} and ${deg(line.hi)}. ${list.filter(x => x.a.contact < line.mid).length} of ${list.length} things here fall below it.`}><div class="glass"><i class="fill" style={{ background: `linear-gradient(${grad})` }} /><i class="maybe" style={{ top: y(line.hi), height: `calc(${y(line.lo)} - ${y(line.hi)})` }} />{list.map(({ t, a }) => <i class={`drop ${hot === t.id ? 'hot' : ''}`} style={{ top: y(a.contact) }} />)}<b style={{ top: y(line.mid) }}><em>{deg(line.mid)}</em></b></div><figcaption>Stings below your line</figcaption></figure>
}
export { LIBRARY, Icon, shapeFor }
export type { View }
