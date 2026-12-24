import { render } from 'preact'
import type { ComponentChildren } from 'preact'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import '@fontsource/young-serif/latin-400.css'
import '@fontsource-variable/figtree/wght.css'
import './style.css'
import { go, useHash } from './ui.tsx'
import { clearUndo, dayCycle, lastUndo, refreshWeather, sampleState, set, takeBack, get, today, useStore } from './store.ts'
import { NAME, WALK, route, zoneOf } from './place.ts'
import type { Zone } from './world/rooms.ts'
import { House } from './house.tsx'
import { Porch, Room, Walk } from './views/room.tsx'
import { CheckIn, useFelt } from './views/checkin.tsx'
import { Thing, Things } from './views/thing.tsx'
import { Ready } from './views/ready.tsx'
import { When } from './views/when.tsx'
import { Drinks } from './views/drinks.tsx'
import { Blanket } from './views/blanket.tsx'
import { Trip } from './views/trip.tsx'
import { CardFacePage, CardMake, Evidence, Help, Lost, Notebook, Settings, Start, Tags, Team } from './views/paper.tsx'
import { Find } from './views/find.tsx'

const OLD: Record<string, string> = { home: 'things', changes: 'ready', log: 'checkin', summary: 'team' } // addresses from the first version
const FREE = ['', 'start', 'help', 'evidence', 'card', 'lost'] // open to anyone; everything else needs a home
export const loadSample = (to = 'living') => { set(sampleState(get().unit)); go(to) }
const SHEETS: Record<string, (p: { arg?: string }) => ComponentChildren> = { thing: ({ arg }) => <Thing id={arg ?? ''} key={arg} />, things: () => <Things />, ready: () => <Ready />, tags: () => <Tags />, when: () => <When />, drinks: () => <Drinks />, blanket: () => <Blanket />, trip: () => <Trip />, notebook: () => <Notebook />, team: () => <Team />, evidence: () => <Evidence />, settings: () => <Settings />, help: () => <Help />, card: () => <CardMake />, start: () => <Start />, lost: () => <Lost /> }
const WIDE = ['blanket', 'trip', 'evidence', 'team', 'tags', 'things']
function App() {
  const s = useStore(), h = useHash().map((x, i) => i ? x : OLD[x] ?? x), card = h[0] === 'card' && h[1] && h[1] !== 'make', locked = !s.ready && !FREE.includes(h[0]) && route(h, s).sheet !== 'lost', r = route(locked ? ['start'] : h, s), last = useRef<Zone>('living'), [find, setFind] = useState(false), felt = useFelt(), zone = (WALK as string[]).includes(r.view) ? r.view as Zone : null, sheet = r.sheet in SHEETS ? r.sheet : '', body = useRef<HTMLDivElement>(null)
  if (zone) last.current = zone
  useLayoutEffect(() => { document.body.dataset.room = r.view; document.body.dataset.sheet = r.sheet; body.current?.scrollTo(0, 0) }, [r.view, r.sheet, r.arg])
  useEffect(() => { document.getElementById('main')?.focus({ preventScroll: true }) }, [r.view, r.sheet, r.arg])
  useEffect(() => { if (s.ready && !s.sample && s.place && (!s.forecast || s.forecast.fetched.slice(0, 13) !== new Date().toISOString().slice(0, 13))) refreshWeather().catch(() => { /* the last forecast stays, with its age shown */ }) }, [s.ready, s.sample, s.place])
  const back = () => { if (sheet === 'thing') { const t = s.touches.find(x => x.id === r.arg); go(t ? zoneOf(t) : last.current) } else if (sheet === 'card') go('ready'); else if (['team', 'evidence', 'settings'].includes(sheet)) go(s.ready ? 'notebook' : ''); else go(zone && s.ready ? zone : '') }
  useLayoutEffect(() => { const f = (e: KeyboardEvent) => { const el = e.target as HTMLElement, typing = /INPUT|SELECT|TEXTAREA/.test(el.tagName) || el.getAttribute('role') === 'gridcell'; if (e.key === 'Escape') { if (find) setFind(false); else if (sheet || r.sheet === 'checkin') back() } else if (typing || e.metaKey || e.ctrlKey || e.altKey) return; else if (e.key === '/' && s.ready) { e.preventDefault(); setFind(true) } else if (zone && !sheet && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { const n = WALK[WALK.indexOf(zone) + (e.key === 'ArrowRight' ? 1 : -1)]; if (n) go(r.sheet === 'checkin' ? 'checkin/' + n : n) } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) })
  if (card) return <main id="main" class="cardpage" tabIndex={-1}><CardFacePage data={h[1]} /></main>
  const view = sheet ? SHEETS[sheet] : null, dc = s.ready ? dayCycle(s, today()) : null, un = lastUndo(), name = sheet === 'card' ? 'Get ready' : ['team', 'evidence', 'settings'].includes(sheet) && s.ready ? 'Notebook' : zone && s.ready ? sheet === 'thing' && r.arg && !s.touches.some(t => t.id === r.arg) ? 'Living room' : NAME[zone] : 'Front door'
  return <>
    <a class="skip" href="#main" onClick={e => { e.preventDefault(); document.getElementById('main')?.focus() }}>Skip to content</a>
    <House r={r} felt={r.sheet === 'checkin' ? felt.felt : undefined} onFelt={felt.next} />
    <header class={`plate ${sheet ? 'shy' : ''}`} data-solid><a href={s.ready ? '#/living' : '#/'}><b>Lukewarm</b><span>{dc ? dc.cycle ? `Day ${dc.day} of cycle ${dc.cycle}` : 'Before your first infusion' : 'for winter on oxaliplatin'}</span></a></header>
    <div class={`corner ${sheet ? 'shy' : ''}`} data-solid>{s.ready ? <button onClick={() => setFind(true)} class="round" aria-label="Find a thing or a page"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5L21 21" /></svg></button> : null}<a class="sos" href="#/help">Throat tight?</a></div>
    <main id="main" tabIndex={-1} aria-label={sheet ? undefined : zone ? NAME[zone] : 'Front door'}>
      {r.sheet === 'porch' ? <Porch start={() => loadSample()} /> : r.sheet === 'checkin' ? <CheckIn zone={zone!} f={felt} /> : zone && !sheet ? <Room zone={zone} /> : null}
      {view ? <section class={`sheet ${WIDE.includes(sheet) ? 'wide' : ''} s-${sheet}`} key={sheet}><div class="sheet-top noprint"><button class="back" onClick={back}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M14 5l-7 7 7 7" /></svg>{name}</button>{s.sample ? <SampleNote /> : null}</div><div class="sheet-body" ref={body}>{view({ arg: r.arg })}</div></section> : null}
    </main>
    {zone && !sheet ? <Walk zone={zone} check={r.sheet === 'checkin'} /> : null}
    {find ? <Find close={() => setFind(false)} /> : null}
    {un ? <Undo key={un.at} label={un.label} /> : null}
  </>
}
export function SampleNote() { return <p class="sample">A made-up person. <a href="#/start">Start my own</a></p> }
function Undo({ label }: { label: string }) { useEffect(() => { const t = setTimeout(clearUndo, 9000); return () => clearTimeout(t) }, []); return <div class="toast" role="status">{label} <button onClick={takeBack}>Undo</button></div> }
render(<App />, document.getElementById('app')!)
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* offline use is a bonus */ }) })
