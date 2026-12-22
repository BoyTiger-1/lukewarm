import { useMemo, useState } from 'preact/hooks'
import { addDays, bandOn, dayHours, dayMean, derive, parse, today, useStore } from '../store.ts'
import { ROOMS, type Assessed } from '../engine/home.ts'
import { Head, dateName, dayName, deg, degU, plural, toUnit, useTween, useWidth, words, gap } from '../ui.tsx'
import { dye, css } from '../cloth.ts'

export function Today() {
  const s = useStore(), d = derive(s), [lifted, setLifted] = useState(false)
  const mid = useTween(d.band.mid), n = d.plan.chosen.length
  if (d.dc.cycle === 0) return <><Head title="Nothing to plan yet."><p>Your first infusion is on {dateName(parse(s.firstDate))}. Before that, cold should feel as it always has. You can already <a href="#/changes">set up the house</a>.</p></Head></>
  const bites = d.list.filter(a => a.contact < d.band.mid), after = bites.filter(a => d.after[a.touch.id].contact < d.band.mid)
  const over = d.dc.day > s.everyDays + 7 && d.dc.cycle >= s.totalCycles
  return <>
    <section class="answer"><p class="where">Day {d.dc.day} of cycle {d.dc.cycle}{over ? ', treatment finished' : ''}</p>
      <h1>Your line is near <span class="fig">{deg(mid)}</span></h1>
      <div class="answer-side"><p>If your fingertip drops below this while you hold something, expect it to bite. We are about 80% sure the true line today is between {deg(d.band.lo)} and {degU(d.band.hi)}.</p><p class="dim">{d.touch.n ? `Shaped by ${plural(d.touch.n, 'touch', 'touches')} you logged.` : 'This is the starting guess for anyone at this point in treatment. Log a few touches and it becomes yours.'}</p></div></section>
    <section class="band"><div class="band-head"><h2>{lifted ? (after.length ? `${plural(n, 'change')}. ${bites.length - after.length} of ${bites.length} come back above it.` : `${plural(n, 'change')}, and nothing is left below it.`) : bites.length ? `${bites.length} of ${plural(d.list.length, 'touch', 'touches')} fall below it.` : 'Nothing in your list falls below it today.'}</h2>
      {n ? <button class="btn" aria-pressed={lifted} onClick={() => setLifted(!lifted)}>{lifted ? 'Show bare hands' : `Apply ${plural(n, 'change')}`}</button> : null}</div>
      <LiftChart list={d.list} after={lifted ? d.after : null} line={d.band} /></section>
    <section class="cols"><div class="c7"><h2>Do these first</h2>{n ? <ol class="lines">{d.plan.chosen.map(f => { const k = Object.values(d.plan.assigned).filter(x => x === f.id).length; return <li><b>{f.name}</b><span>{words(f.how)}</span><em>{plural(k, 'touch', 'touches')}</em></li> })}</ol> : <p>No changes needed for the things on your list today. If something still bites, <a href="#/log">log it</a> and this page will catch up.</p>}<p><a href="#/changes">Adjust or print the list</a></p></div>
      <div class="c5"><Week /></div></section>
  </>
}

function LiftChart({ list, after, line }: { list: Assessed[]; after: Record<string, Assessed> | null; line: { lo: number; mid: number; hi: number } }) {
  const [ref, w] = useWidth<HTMLDivElement>(1200), narrow = w < 700, [hot, setHot] = useState<string | null>(null)
  const order = useMemo(() => ROOMS.flatMap(r => list.filter(a => a.touch.room === r).sort((a, b) => a.contact - b.contact)), [list])
  const H = narrow ? 420 : 470, L = narrow ? 34 : 48, R = narrow ? 4 : 118, top = 14, bot = narrow ? 24 : 34, lo = Math.min(4, Math.floor(Math.min(...list.map(a => a.contact)) - 1)), hi = 33
  const y = (t: number) => top + (hi - t) / (hi - lo) * (H - top - bot), x = (i: number) => L + (i + .5) * (w - L - R) / order.length
  const ticks = [5, 10, 15, 20, 25, 30].filter(t => t > lo), sel = order.find(a => a.touch.id === hot), rooms = ROOMS.map(r => ({ r, i: order.findIndex(a => a.touch.room === r), n: order.filter(a => a.touch.room === r).length })).filter(q => q.n)
  const show = (a: Assessed) => after?.[a.touch.id] ?? a
  return <div class="chart lift" ref={ref}>
    <svg width={w} height={H} role="img" aria-label={`Fingertip temperature for each of ${list.length} touches against a line at ${degU(line.mid)}. The same numbers are in the table on the Things page.`} onPointerLeave={() => setHot(null)}>
      <rect x={L} y={y(line.mid)} width={w - L - R} height={y(lo) - y(line.mid)} class="under" />
      {ticks.map(t => <g><line x1={L} x2={w - R} y1={y(t)} y2={y(t)} class="grid" /><text x={0} y={y(t) + 4} class="tick">{Math.round(toUnit(t))}°</text></g>)}
      <rect x={L} y={y(line.hi)} width={w - L - R} height={y(line.lo) - y(line.hi)} class="unsure" />
      <line x1={L} x2={w - R} y1={y(line.mid)} y2={y(line.mid)} class="yarn" />
      {rooms.map(q => <text x={x(q.i) - 6} y={H - 6} class="tick room">{narrow ? ({ Kitchen: 'Kitchen', Bathroom: 'Bath', 'Around the house': '', 'Front door': 'Door', Car: 'Car', 'Out and about': '' } as Record<string, string>)[q.r] : q.r}</text>)}
      {order.map((a, i) => { const b = show(a), below = b.contact < line.mid; return <g class={`dot ${hot === a.touch.id ? 'hot' : ''}`} style={{ transform: `translate(${x(i)}px, ${y(b.contact)}px)`, transitionDelay: `${i * 18}ms` }} onPointerEnter={() => setHot(a.touch.id)} onClick={() => setHot(a.touch.id)}><rect x={-Math.max(8, (w - L - R) / order.length / 2)} y={-22} width={Math.max(16, (w - L - R) / order.length)} height={44} fill="transparent" />
        <path d={below ? 'M-8-6h16L0 8z' : 'M-8 6h16L0-8z'} fill={css(dye(b.contact, line.mid))} class={`knot ${below ? 'c' : 'w'}`} /></g> })}
      {!narrow ? <text x={w - R + 12} y={y(line.mid) + 5} class="yarnname">Your line, {deg(line.mid)}</text> : null}
    </svg>
    <p class="readout" aria-live="polite">{sel ? <><b>{sel.touch.name}</b> sits at {deg(sel.tObj)}. Held for {sel.touch.seconds} seconds, your fingertip falls to {deg(show(sel).contact)}. <a href={`#/home/${sel.touch.id}`}>Look closer</a></> : <>Each triangle is one thing you touch, at the coldest your fingertip gets. Pointing down means below your line. The shaded strip is where the line could be.</>}</p>
  </div>
}

function Week() {
  const s = useStore(), days = Array.from({ length: 10 }, (_, i) => { const date = addDays(today(), i), b = bandOn(s, date); const m = s.forecast ? dayMean(s.forecast, date) : null, hrs = s.forecast ? dayHours(s.forecast, date) : []; return { date, b, m, hi: hrs.length ? Math.max(...hrs.map(h => h.temp)) : null } }).filter(d => d.b)
  // An easy day has a low line and mild air. Rank by the two together, in the same units.
  const score = (d: typeof days[number]) => d.b!.mid - (d.m ?? 0) * .35, best = [...days].sort((a, b) => score(a) - score(b)).slice(0, 2).map(d => d.date).sort()
  return <><h2>Ten days ahead</h2><table class="week"><caption class="sr">Your line and the outdoor high for the next ten days</caption><thead><tr><th>Day</th><th class="num">Your line</th><th class="num">Outside</th><td /></tr></thead><tbody>{days.map(d => <tr class={best.includes(d.date) ? 'best' : ''}><th scope="row">{dayName(parse(d.date))} {parse(d.date).getDate()}</th><td class="num">{deg(d.b!.mid)}</td><td class="num">{d.hi === null ? '–' : deg(d.hi)}</td><td>{best.includes(d.date) ? 'easiest' : ''}</td></tr>)}</tbody></table>
    <p class="dim">{s.forecast ? <>Highs from Open-Meteo{s.forecast.sample ? ', real January days replayed for the sample' : ''}. Day-ahead hourly forecasts were off by {gap(1.78)} on average when we checked them against ten US airports.</> : <><a href="#/settings">Add your town</a> to see the weather next to your line.</>}</p></>
}

