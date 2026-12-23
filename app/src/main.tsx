import { render } from 'preact'
import { useEffect, useLayoutEffect } from 'preact/hooks'
import '@fontsource-variable/familjen-grotesk/wght.css'
import './style.css'
import { dateName, useHash } from './ui.tsx'
import { dayCycle, parse, refreshWeather, set, today, useStore } from './store.ts'
import { Landing } from './views/landing.tsx'
import { Today } from './views/today.tsx'
import { HomeView, ThingView } from './views/home.tsx'
import { Changes } from './views/changes.tsx'
import { Outing } from './views/outing.tsx'
import { Drinks } from './views/drinks.tsx'
import { Blanket } from './views/blanket.tsx'
import { When } from './views/when.tsx'
import { Tags } from './views/tags.tsx'
import { LogView } from './views/log.tsx'
import { Card, Evidence, Help, Settings, Start, Summary } from './views/more.tsx'

const NAV: [string, string][] = [['today', 'Today'], ['home', 'Things'], ['changes', 'Changes'], ['out', 'Going out'], ['when', 'When can I?'], ['blanket', 'Blanket']]
const NEEDS = ['today', 'home', 'changes', 'out', 'drinks', 'when', 'tags', 'blanket', 'log', 'summary']
const UNDER: Record<string, string> = { drinks: 'when', tags: 'changes', log: 'today', summary: 'blanket' }
function App() {
  const s = useStore(), h = useHash(); let r = h[0] || 'welcome'
  if (NEEDS.includes(r) && !s.ready) r = 'start'
  const landing = r === 'welcome', ahead = s.ready && ['home', 'changes', 'tags', 'drinks'].includes(r) && dayCycle(s, today()).cycle === 0
  useLayoutEffect(() => { document.documentElement.dataset.theme = landing || r === 'card' ? 'day' : s.theme; document.body.dataset.route = r }, [r, s.theme])
  useEffect(() => { if (s.ready && !s.sample && s.place && (!s.forecast || s.forecast.fetched.slice(0, 13) !== new Date().toISOString().slice(0, 13))) refreshWeather().catch(() => { /* the last forecast stays, with its age shown */ }) }, [s.ready, s.sample, s.place])
  useEffect(() => { document.getElementById('main')?.focus({ preventScroll: true }) }, [r])
  const view = r === 'today' ? <Today /> : r === 'home' ? (h[1] ? <ThingView id={h[1]} key={h[1]} /> : <HomeView />) : r === 'changes' ? <Changes /> : r === 'out' ? <Outing /> : r === 'drinks' ? <Drinks /> : r === 'when' ? <When /> : r === 'tags' ? <Tags /> : r === 'blanket' ? <Blanket /> : r === 'log' ? <LogView thing={h[1]} key={h[1]} />
    : r === 'summary' ? <Summary /> : r === 'card' ? <Card data={h[1]} /> : r === 'evidence' ? <Evidence /> : r === 'settings' ? <Settings /> : r === 'help' ? <Help /> : r === 'start' ? <Start /> : <Landing />
  if (r === 'card') return <main id="main" tabIndex={-1}>{view}</main>
  return <>
    <a class="skip" href="#main" onClick={e => { e.preventDefault(); document.getElementById('main')?.focus() }}>Skip to content</a>
    <header class="mast"><a class="brand" href="#/"><svg viewBox="0 0 24 22" width="24" height="22" aria-hidden="true"><path class="w" d="M0 0l12 7 12-7v5l-12 7L0 5z" /><path class="c" d="M0 10l12 7 12-7v5l-12 7-12-7z" /></svg>Lukewarm</a>
      {s.ready && !landing ? <nav aria-label="Main">{NAV.map(([k, n]) => <a href={`#/${k}`} aria-current={r === k ? 'page' : UNDER[r] === k ? 'true' : undefined}>{n}</a>)}</nav> : null}
      <div class="mast-right"><a href="#/help" class="help">Throat tight?</a>{s.ready && !landing ? <a class="btn" href="#/log">Check in</a> : landing ? <a href={s.ready ? '#/today' : '#/start'}>{s.ready ? 'Open my plan' : 'Set up'}</a> : null}</div></header>
    {s.sample && !landing ? <p class="sample">You are looking at a made-up person: day 3 of cycle 4, in January. <button class="link" onClick={() => { set({ ready: false, sample: false }); location.hash = '#/start' }}>Start my own</button></p> : null}
    {ahead ? <p class="sample">Your first infusion is on {dateName(parse(s.firstDate))}. This page shows day 3 after it, when cold usually bites most, so the house can be ready.</p> : null}
    <main id="main" tabIndex={-1}>{view}</main>
    <footer class="foot"><p>Lukewarm is a planning aid, not medical advice. It does not diagnose, and it has not been tested in a clinical trial. Your care team's instructions come first.</p><nav aria-label="More"><a href="#/drinks">Warm a drink</a><a href="#/tags">Tags for the house</a><a href="#/summary">Page for my team</a><a href="#/card/make">Helper card</a><a href="#/evidence">How we know</a><a href="#/settings">Settings and data</a></nav></footer>
  </>
}

render(<App />, document.getElementById('app')!)
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* offline use is a bonus */ }) })
