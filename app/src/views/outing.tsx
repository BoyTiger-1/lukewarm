import { useMemo, useState } from 'preact/hooks'
import { addDays, dayCycle, dayHours, derive, get, parse, set, T0, today, useStore } from '../store.ts'
import { LEGS, runOuting, type Leg, type Hour } from '../engine/outing.ts'
import { COVERS, levelOf } from '../engine/home.ts'
import { bandAt } from '../engine/line.ts'
import { Choice, Head, Mark, Pick, dateName, dayName, deg, degU, toUnit, useWidth } from '../ui.tsx'
const clock = (h: number) => get().unit === 'F' ? `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}` : `${String(h).padStart(2, '0')}:00`
export function Outing() {
  const s = useStore(), d = derive(s), [off, setOff] = useState('0'), date = addDays(today(), Number(off)), dc = dayCycle(s, date), cy = Math.max(1, dc.cycle), line = bandAt(d.touch, dc.day, cy)
  const real = s.forecast ? dayHours(s.forecast, date) : [], hours: Hour[] = real.length === 24 ? real : Array.from({ length: 24 }, () => ({ time: '', temp: s.climate.outside, wind: 3 }))
  const nowH = new Date().getHours(), from = off === '0' ? Math.min(20, Math.max(7, nowH)) : 7, slots = Array.from({ length: Math.max(1, 21 - from) }, (_, i) => from + i)
  const runs = useMemo(() => slots.map(h => ({ h, r: runOuting(s.legs, h, hours, T0[s.hands], d.touch, dc.day, cy, s.climate.room) })), [s, off, from]), best = runs.reduce((a, b) => b.r.worst < a.r.worst - .005 ? b : a, runs[0]), [pick, setPick] = useState<number | null>(null)
  const cur = runs.find(x => x.h === pick) ?? best, r = cur.r, upd = (i: number, p: Partial<Leg>) => set({ legs: s.legs.map((l, j) => j === i ? { ...l, ...p } : l) })
  const bad = [...r.touches.filter(t => t.level !== 'fine').map(t => ({ at: t.at, what: t.name, p: t.p, temp: t.contact })), ...r.legs.map((l, i) => ({ at: l.end, what: `Air, ${LEGS.find(k => k.id === s.legs[i].kind)!.name.toLowerCase()}`, p: l.p, temp: l.low })).filter(x => levelOf(x.p) !== 'fine')].sort((a, b) => a.at - b.at)
  const crossed = r.trace.temp.findIndex(t => t < line.mid)
  if (!s.legs.length) return <><Head title="Where are you going?"><p>Add the parts of your trip and we will walk your fingers through it.</p></Head><Legs legs={s.legs} upd={upd} /></>
  return <>
    <section class="answer"><h1>{s.legs.some(l => LEGS.find(k => k.id === l.kind)!.place === 'out') ? `Leave at ${clock(cur.h)}${cur === best ? '' : '?'}` : 'You stay indoors'}</h1><div class="answer-side"><p>{crossed < 0 ? <>Your fingers stay above your line the whole way. The coldest they get is {degU(r.coldest)}.</> : <>Your fingers would cross your line after <b>{Math.max(1, Math.round(r.trace.min[crossed]))} minutes</b>, and get as low as {degU(r.coldest)}.</>} It will be about {degU(hours[cur.h].temp)} outside.</p>{cur !== best ? <p><button class="link" onClick={() => setPick(null)}>Go back to the easiest hour, {clock(best.h)}</button></p> : <p class="dim">The easiest hour left on {dateName(parse(date))}, judged by the worst moment of the trip.</p>}</div></section>
    <Trace r={r} line={line} legs={s.legs} />
    <div class="slots" role="group" aria-label="Leaving time">{runs.map(x => <button aria-pressed={x.h === cur.h} class={levelOf(x.r.worst)} onClick={() => setPick(x.h)} title={`${clock(x.h)}, ${deg(hours[x.h].temp)}`}><span>{clock(x.h).replace(':00', '').replace(' ', '')}</span><i style={{ height: `${6 + 44 * x.r.worst}px` }} /></button>)}</div>
    <p class="dim">Bar height is the chance that the worst moment bites, for each leaving hour.</p>
    <section class="cols"><div class="c7"><h2>Your trip</h2><Legs legs={s.legs} upd={upd} /></div>
      <div class="c5"><Choice label="Day" name="day" value={off} options={['0', '1', '2', '3'].map(o => [o, o === '0' ? 'Today' : dayName(parse(addDays(today(), Number(o))))])} onChange={v => { setOff(v); setPick(null) }} />
        <h2 class="gap">Moments to plan for</h2>{bad.length ? <ul class="lines">{bad.map(b => <li><b>{b.what}</b><span>minute {Math.max(1, Math.round(b.at))}, down to {deg(b.temp)}</span><Mark level={levelOf(b.p)} /></li>)}</ul> : <p>None. Enjoy it.</p>}
        <p class="dim">Cold air can also catch your throat. A scarf over your mouth warms what you breathe. {s.forecast ? s.forecast.sample ? 'Sample weather.' : '' : <><a href="#/settings">Add your town</a> for a real forecast. Until then we assume {degU(s.climate.outside)} all day.</>}</p></div></section>
  </>
}
function Legs({ legs, upd }: { legs: Leg[]; upd: (i: number, p: Partial<Leg>) => void }) {
  return <><ol class="legs">{legs.map((l, i) => { const k = LEGS.find(x => x.id === l.kind)!; return <li><b>{k.name}</b><label><span class="sr">Minutes</span><input type="number" min={1} max={240} value={l.minutes} onChange={e => upd(i, { minutes: Math.max(1, Math.min(240, Number(e.currentTarget.value) || 1)) })} /> min</label>{k.place === 'in' ? <span class="dim">bare hands</span> : <label><span class="sr">Hands</span><select value={l.glove} onChange={e => upd(i, { glove: e.currentTarget.value })}>{['none', 'knit', 'winter'].map(c => <option value={c} selected={l.glove === c}>{COVERS[c].name}</option>)}</select></label>}<button class="link" aria-label={`Remove ${k.name}`} onClick={() => set({ legs: legs.filter((_, j) => j !== i) })}>Remove</button></li> })}</ol>
    <div class="adder"><Pick label="Add a part" value="" options={[['', 'Choose'], ...LEGS.map(k => [k.id, k.name] as [string, string])]} onChange={v => { const k = LEGS.find(x => x.id === v); if (k) set({ legs: [...legs, { kind: k.id, minutes: k.minutes, glove: 'none' }] }) }} />{legs.length ? <button class="btn ghost" onClick={() => set({ legs: legs.map(l => ({ ...l, glove: LEGS.find(k => k.id === l.kind)!.place === 'in' ? 'none' : 'winter' })) })}>Insulated gloves throughout</button> : null}</div></>
}
function Trace({ r, line, legs }: { r: ReturnType<typeof runOuting>; line: { lo: number; mid: number; hi: number }; legs: Leg[] }) {
  const [ref, w] = useWidth<HTMLDivElement>(1200), H = w < 700 ? 300 : 380, L = 48, R = 8, top = 30, bot = 30, total = r.trace.min.at(-1)!, lo = Math.min(4, Math.floor(Math.min(r.coldest, ...r.touches.map(t => t.contact)) - 1)), hi = 35
  const x = (m: number) => L + m / total * (w - L - R), y = (t: number) => top + (hi - t) / (hi - lo) * (H - top - bot), p = 'M' + r.trace.min.map((m, i) => `${x(m).toFixed(1)} ${y(r.trace.temp[i]).toFixed(1)}`).join('L'), step = total > 90 ? 30 : total > 40 ? 10 : 5
  return <div class="chart" ref={ref}><svg width={w} height={H} role="img" aria-label={`Finger temperature through the trip. Lowest ${degU(r.coldest)}. Your line is ${degU(line.mid)}.`}><rect x={L} y={y(line.mid)} width={w - L - R} height={Math.max(0, y(lo) - y(line.mid))} class="under" /><rect x={L} y={y(line.hi)} width={w - L - R} height={y(line.lo) - y(line.hi)} class="unsure" />
    {[5, 10, 15, 20, 25, 30].filter(q => q > lo).map(q => <g><line x1={L} x2={w - R} y1={y(q)} y2={y(q)} class="grid" /><text x={0} y={y(q) + 4} class="tick">{Math.round(toUnit(q))}°</text></g>)}{Array.from({ length: Math.floor(total / step) + 1 }, (_, i) => <text x={x(i * step)} y={H - 6} class="tick mid">{i * step}{i ? '' : ' min'}</text>)}
    {r.legs.map((l, i) => <g><line x1={x(l.start)} x2={x(l.start)} y1={8} y2={H - bot} class="stop" />{x(l.end) - x(l.start) > 62 ? <text x={x(l.start) + 6} y={20} class="tick">{LEGS.find(k => k.id === legs[i].kind)!.name}</text> : null}</g>)}
    <line x1={L} x2={w - R} y1={y(line.mid)} y2={y(line.mid)} class="yarn" /><path d={p} class="curve cov" />{r.touches.map(t => <g class="touchpt"><line x1={x(t.at)} x2={x(t.at)} y1={y(t.finger)} y2={y(t.contact)} /><path transform={`translate(${x(t.at)} ${y(t.contact)})`} d={t.contact < line.mid ? 'M-7-5h14L0 7z' : 'M-7 5h14L0-7z'} class={t.contact < line.mid ? 'c' : 'w'}><title>{t.name}: {deg(t.contact)}</title></path></g>)}</svg>
    <p class="readout">The curve is your finger. Triangles are things you touch on the way, at the temperature your fingertip drops to.</p></div>
}
