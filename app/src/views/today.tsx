import { useMemo, useState } from 'preact/hooks'
import { addDays, bandOn, dayHours, dayMean, derive, parse, T0, today, useStore } from '../store.ts'
import { ROOMS, type Assessed } from '../engine/home.ts'
import { easyFrom, wishTemps, WISHES } from '../engine/when.ts'
import { Empty, dateName, dayName, deg, degU, plural, useTween, words } from '../ui.tsx'
import { HangChart, Icon, Knitted } from '../knit.tsx'
import { shapeFor } from '../shapes.ts'
import { dye } from '../cloth.ts'

export function Today() {
  const s = useStore(), d = derive(s), [lifted, setLifted] = useState(false), [hot, setHot] = useState<string | null>(null)
  const mid = useTween(d.band.mid), n = d.plan.chosen.length, narrow = innerWidth < 760
  const order = useMemo(() => ROOMS.flatMap(r => d.list.filter(a => a.touch.room === r).sort((a, b) => a.contact - b.contact)), [d])
  if (d.dc.cycle === 0) return <Empty title="Nothing to plan yet." shape="glove"><p>Your first infusion is on {dateName(parse(s.firstDate))}. Until then cold should feel the way it always has.</p><p class="row"><a class="btn" href="#/changes">Get the house ready</a><a href="#/settings">Change the date</a></p></Empty>
  if (!d.list.length) return <Empty title="Your list is empty." shape="front-door"><p>Add a few things you touch every day and this page will sort them for you.</p><p class="row"><a class="btn" href="#/home">Choose things</a></p></Empty>
  // A change that is ticked off is already in place, so its touches start warm.
  const made = (a: Assessed) => s.done.includes(d.plan.assigned[a.touch.id]) ? d.after[a.touch.id] : a, bites = d.list.filter(a => made(a).contact < d.band.mid), left = bites.filter(a => d.after[a.touch.id].contact < d.band.mid), show = (a: Assessed) => lifted ? d.after[a.touch.id] : made(a)
  const done = d.plan.chosen.filter(f => s.done.includes(f.id)).length, over = d.dc.day > s.everyDays + 7 && d.dc.cycle >= s.totalCycles
  // A phone cannot hold thirty columns, so it gets the twelve touched most often on the cold side.
  const shown = narrow ? [...order].sort((a, b) => b.p * b.touch.perDay - a.p * a.touch.perDay).slice(0, 12).sort((a, b) => a.contact - b.contact) : order
  const sel = order.find(a => a.touch.id === hot), lo = Math.min(3, Math.floor(Math.min(...order.map(a => a.contact)) - 1)), rooms = ROOMS.map(r => [r, shown.filter(a => a.touch.room === r).length] as const).filter(x => x[1])
  const logged = s.logs.some(l => l.date === today())
  return <>
    <section class="now"><h1>Your line is near <span class="fig">{deg(mid)}</span></h1><p>Day {d.dc.day} of cycle {d.dc.cycle}{over ? ', treatment finished' : ''}. If your fingertip drops below this, expect it to bite. The true line is probably between {deg(d.band.lo)} and {degU(d.band.hi)}{d.touch.n ? `, going by ${plural(d.touch.n, 'touch', 'touches')} you logged` : '. That is a starting guess until you log a few touches'}.</p></section>
    <section class="bleed band"><div class="band-head"><h2>{lifted ? (left.length ? `${bites.length - left.length} of ${bites.length} come back above it` : 'Nothing is left below it') : bites.length ? `${bites.length} of ${plural(d.list.length, 'touch', 'touches')} ${bites.length === 1 && d.list.length > 1 ? 'falls' : 'fall'} below it` : done ? 'Covered: nothing falls below it' : 'Nothing on your list falls below it today'}</h2>{n > done ? <button class="btn" aria-pressed={lifted} onClick={() => setLifted(!lifted)}>{lifted ? 'Show it as it is now' : `Apply ${plural(n - done, done ? 'more change' : 'change')}`}</button> : null}</div>
      <HangChart bars={shown.map(a => ({ key: a.touch.id, name: a.touch.name, to: show(a).contact }))} line={d.band} lo={lo} height={narrow ? 300 : Math.max(300, Math.min(520, innerHeight * .47))} unit={t => deg(t)} hot={hot} onHot={setHot} label={`Fingertip temperature for ${shown.length} touches against a line at ${degU(d.band.mid)}. The same numbers are on the Things page.`}
        foot={i => { const a = shown[i]; return <a href={`#/home/${a.touch.id}`} class={hot === a.touch.id ? 'hot' : ''} aria-label={`${a.touch.name}, ${deg(show(a).contact)}`} onPointerEnter={() => setHot(a.touch.id)} onFocus={() => setHot(a.touch.id)}><Icon shape={shapeFor(a.touch.id, a.touch.name)} size={narrow ? 20 : 26} /></a> }} />
      {narrow ? null : <div class="hang-rooms" style={{ gridTemplateColumns: rooms.map(r => `minmax(0, ${r[1]}fr)`).join(' ') }} aria-hidden="true">{rooms.map(([r, k]) => <span>{k > 1 || r !== 'Out and about' ? r : 'Out'}</span>)}</div>}
      <p class="readout" aria-live="polite">{sel ? <><b>{sel.touch.name}</b> sits at {deg(sel.tObj)}. Held for {sel.touch.seconds} seconds, your fingertip falls to {deg(show(sel).contact)}. <a href={`#/home/${sel.touch.id}`}>Look closer</a></> : <>Every column is one thing you touch. The stitches hang down to the coldest your fingertip gets. Past the line they turn blue.{narrow ? ' Showing the twelve that matter most.' : ''}</>}</p></section>
    <section class="todo"><div class="todo-main"><h2>{n ? done === n ? 'All set for today' : done ? `${plural(n - done, 'thing')} left to do` : 'Do these first' : 'No changes needed today'}</h2>{n ? <ol class="lines">{d.plan.chosen.map(f => { const k = Object.values(d.plan.assigned).filter(x => x === f.id).length; return <li class={s.done.includes(f.id) ? 'done' : ''}><FixIcon id={f.id} /><div><b>{f.name}</b><span>{words(f.how)}</span></div><em>{plural(k, 'touch', 'touches')}</em></li> })}</ol> : <p>If something still bites, <a href="#/log">tell us</a> and this page will catch up.</p>}<p class="row">{n ? <a class="btn ghost" href="#/changes">Tick off, swap or print</a> : null}<a class="btn ghost" href="#/log">{logged ? 'Add to today\'s check-in' : 'Check in: what bit you?'}</a></p></div>
      <Ahead /></section>
  </>
}
export function FixIcon({ id }: { id: string }) { const shape = id.startsWith('gloves-kitchen') ? 'walk' : id.startsWith('gloves') ? 'glove' : id === 'warm-tap' ? 'hand-wash' : id === 'swap-wood' ? 'wooden-spoon' : 'sleeve'; return <Knitted shape={shape} color={dye(28, 21)} class="fixic" /> }

function Ahead() {
  const s = useStore(), d = derive(s), cy = Math.max(1, d.dc.cycle), start = addDays(today(), 1 - d.dc.day)
  const days = Array.from({ length: 7 }, (_, i) => { const date = addDays(today(), i), b = bandOn(s, date), h = s.forecast ? dayHours(s.forecast, date) : [], m = s.forecast ? dayMean(s.forecast, date) : null; return { date, b, hi: h.length ? Math.max(...h.map(x => x.temp)) : null, m } }).filter(x => x.b)
  const max = Math.max(...days.map(x => x.b!.mid)), min = Math.min(...days.map(x => x.b!.mid)) - 3
  const next = WISHES.map(w => ({ w, a: easyFrom(d[w.channel], wishTemps(w, s.climate, T0[s.hands]), cy, Math.max(s.everyDays, d.dc.day), s.teamDays) })).filter(x => x.a.day && x.a.day > d.dc.day).sort((a, b) => a.a.day! - b.a.day!).slice(0, 2)
  return <div class="todo-side"><h2>The week ahead</h2><div class="wk">{days.map(x => <div><div class="wk-bar"><i style={{ height: `${18 + 82 * (x.b!.mid - min) / Math.max(1, max - min)}%`, background: `rgb(${dye(20.5 - (x.b!.mid - 15.5) * 1.55, 17.6).map(Math.round).join(' ')})` }} /></div><b>{deg(x.b!.mid)}</b><span>{dayName(parse(x.date))}</span><span class="dim">{x.hi === null ? '' : `${deg(x.hi)} out`}</span></div>)}</div>
    {next.length ? <p>{next.map(({ w, a }, i) => <>{i ? ' ' : ''}<b>{w.short}</b> probably from {dateName(parse(addDays(start, a.day! - 1)))}.</>)} <a href="#/when">See when other things ease</a></p> : <p><a href="#/when">See when things ease</a></p>}
    <p class="dim">{s.forecast ? s.forecast.sample ? 'Outdoor highs are real January days from Minneapolis, replayed for the sample.' : 'Outdoor highs from Open-Meteo.' : <><a href="#/settings">Add your town</a> to see the weather too.</>}</p></div>
}
