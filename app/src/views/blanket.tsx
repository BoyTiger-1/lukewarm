import { useState } from 'preact/hooks'
import { addDays, dayCycle, derive, get, infusions, parse, set, today, useStore } from '../store.ts'
import { bandAt } from '../engine/line.ts'
import { LIBRARY } from '../engine/home.ts'
import { shapeFor } from '../shapes.ts'
import { Knit, Knitted } from '../knit.tsx'
import { dye } from '../cloth.ts'
import { blanket } from './landing.tsx'
import { dateName, deg, degU, plural } from '../ui.tsx'
const FELT = ['Fine', 'Prickled', 'Hurt']
export function Blanket() {
  const s = useStore(), d = derive(s), inf = infusions(s), days = s.everyDays, PER = innerWidth < 700 ? 3 : days > 16 ? 4 : 6, ROW = 5, [sel, setSel] = useState<string>(today())
  const memo = new Map<string, number>(), bandAt_ = (cy: number, day: number) => { const k = cy + '|' + day; let v = memo.get(k); if (v === undefined) { v = bandAt(d.touch, day, cy).mid; memo.set(k, v) } return v }
  const logsOn = (date: string) => s.logs.filter(l => l.date === date), dc = dayCycle(s, sel), b = dc.cycle ? bandAt(d.touch, dc.day, dc.cycle) : null, lingering = inf.map((_, i) => { let n = 0; for (let k = 1; k <= days; k++) if (bandAt_(i + 1, k) >= 18) n++; return n })
  return <div class="blanket"><div class="blanket-main"><header class="bar"><h1>Your treatment so far, and to come</h1><p>One row per cycle, one block per day. Blue days bite, red days are close to normal. Past days bend to what you logged; the rest is a forecast.</p></header>
    <div class="bl" style={{ '--days': days, '--rows': inf.length, '--per': PER }}><div class="bl-days" aria-hidden="true">{Array.from({ length: days }, (_, i) => <span>{i + 1}</span>)}</div>
      <div class="bl-cy" aria-hidden="true">{inf.map((_, i) => <span>{i + 1}</span>)}</div>
      <div class="bl-cloth"><Knit class="lead" cols={days * PER} rows={inf.length * ROW} at={(x, r) => blanket(bandAt_(Math.floor(r / ROW) + 1, Math.floor(x / PER) + 1))} dep={inf.map((_, i) => bandAt_(i + 1, 3).toFixed(2) + bandAt_(i + 1, 8).toFixed(2)).join() + days} /><div class="bl-grid" role="grid" aria-label="Days of treatment">{inf.map((start, c) => <div role="row">{Array.from({ length: days }, (_, i) => { const date = addDays(start, i), l = logsOn(date), m = bandAt_(c + 1, i + 1); return <button role="gridcell" tabIndex={date === sel || (i === 0 && c === 0) ? 0 : -1} aria-selected={date === sel} data-date={date} aria-label={`Cycle ${c + 1}, day ${i + 1}, ${dateName(parse(date))}. Line ${degU(m)}.${l.length ? ` ${plural(l.length, 'entry', 'entries')}.` : ''}`} class={`${date === today() ? 'now' : ''} ${date > today() ? 'ahead' : ''}`} onClick={() => setSel(date)} onKeyDown={e => { const q = ({ ArrowRight: 1, ArrowLeft: -1, ArrowDown: days, ArrowUp: -days } as Record<string, number>)[e.key]; if (q) { e.preventDefault(); const n = addDays(date, q); setSel(n); (document.querySelector(`[data-date="${n}"]`) as HTMLElement | null)?.focus() } }}>{l.length ? <i class={l.some(x => x.felt) ? 'b' : 'w'}>{l.length}</i> : null}</button> })}</div>)}</div></div></div>
    <p class="key"><span><i class="b" /> you logged a reaction</span><span><i class="w" /> you logged only fine ones</span><span><i class="n" /> today</span></p>
    </div>
    <aside class="blanket-side"><h2>{date1(sel)}</h2>{b ? <p class="dayline"><Knitted shape="tiles" color={blanket(b.mid)} class="patch" /><span>Day {dc.day} of cycle {dc.cycle}<b>{degU(b.mid)}</b>likely {deg(b.lo)} to {deg(b.hi)}</span></p> : <p>Outside your treatment dates.</p>}
      {logsOn(sel).length ? <ul class="moments">{logsOn(sel).map(l => <li><Knitted shape={l.channel === 'sip' ? 'glass' : shapeFor(LIBRARY.find(t => t.name === l.name)?.id ?? '', l.name)} color={dye(l.felt ? 21 - l.felt * 5 : 28, 21)} /><div><b>{l.name}</b><span>{FELT[l.felt]}, {l.channel === 'sip' ? 'drink' : 'fingertip'} at {deg(l.temp)}</span></div><button class="link" onClick={() => set({ logs: get().logs.filter(x => x.id !== l.id) })} aria-label={`Delete ${l.name}`}>Delete</button></li>)}</ul> : <p class="dim">{sel > today() ? 'Not here yet.' : 'Nothing logged.'} {sel <= today() ? <a href="#/log">Check in</a> : null}</p>}
      <h2>Is it lasting longer?</h2><div class="lasting" role="img" aria-label={`Days with the line above ${degU(18)}, by cycle: ${lingering.join(', ')}`}>{inf.map((x, i) => <div class={x > today() ? 'ahead' : ''}><span>{i + 1}</span><i style={{ width: `${lingering[i] / Math.max(1, ...lingering) * 100}%` }} /><b>{lingering[i]}</b></div>)}</div><p class="dim">Days in each cycle with the line above {degU(18)}. Paler rows are expected, not yet seen.</p>
      <p class="dim">In a study that followed 28 people on oxaliplatin, cold symptoms lasting four days or more after the third cycle went with lasting neuropathy later (<a href="https://doi.org/10.1016/j.pain.2009.03.024" target="_blank" rel="noreferrer">Attal 2009</a>). If yours are stretching out, tell your team.</p><p><a class="btn ghost" href="#/summary">Make a page for my team</a></p></aside></div>
}
const date1 = (d: string) => d === today() ? `Today, ${dateName(parse(d))}` : dateName(parse(d))
