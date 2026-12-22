import { useMemo, useState } from 'preact/hooks'
import { derive, get, set, T0, useStore } from '../store.ts'
import { COVERS, ROOMS, SOURCE_LABEL, LIBRARY, assess, tempOf, typicalCurve, type Room, type Source, type Touch } from '../engine/home.ts'
import { MATERIALS, material } from '../engine/materials.ts'
import { Choice, Head, Mark, Num, Pick, deg, degU, fromUnit, go, plural, toUnit, useWidth } from '../ui.tsx'

const upd = (id: string, p: Partial<Touch>) => set({ touches: get().touches.map(t => t.id === id ? { ...t, ...p } : t) })
export function HomeView() {
  const s = useStore(), d = derive(s), [adding, setAdding] = useState(false), have = new Set(s.touches.map(t => t.id)), spare = LIBRARY.filter(t => !have.has(t.id))
  return <><Head title={`${plural(d.list.length, 'thing')} you touch`}><p>Sorted by how cold your fingertip gets, not by how cold the thing is. Open one to see the cooling curve and what a glove would do.</p></Head>
    {ROOMS.map(r => { const l = d.list.filter(a => a.touch.room === r).sort((a, b) => a.contact - b.contact); return l.length ? <section class="room"><h2>{r}</h2><table class="things"><thead><tr><th>Thing</th><th class="wide">Made of</th><th class="num">It is</th><th class="num">You feel</th><th>Today</th></tr></thead><tbody>{l.map(a => <tr><th scope="row"><a href={`#/home/${a.touch.id}`}>{a.touch.name}</a></th><td class="wide">{material(a.touch.mat).name}</td><td class="num">{deg(a.tObj)}</td><td class="num strong">{deg(a.contact)}</td><td><Mark level={a.level} /></td></tr>)}</tbody></table></section> : null })}
    <section class="room"><h2>Add something</h2><div class="adder">{spare.length ? <Pick label="From the list" value="" options={[['', 'Choose a common thing'], ...spare.map(t => [t.id, t.name] as [string, string])]} onChange={id => { const t = LIBRARY.find(x => x.id === id); if (t) set({ touches: [...get().touches, structuredClone(t)] }) }} /> : null}<button class="btn ghost" aria-expanded={adding} onClick={() => setAdding(!adding)}>Describe your own</button></div>{adding ? <Own done={() => setAdding(false)} /> : null}</section></>
}
const SOLID: [string, string][] = [['', 'Solid or thick'], ['0.0015', 'Thin sheet, about 1.5 mm'], ['0.004', 'About 4 mm'], ['fluid', 'Thin wall with liquid behind it']]
function Own({ done }: { done: () => void }) {
  const [name, setName] = useState(''), [mat, setMat] = useState('steel'), [source, setSource] = useState<Source>('outside'), [room, setRoom] = useState<Room>('Front door'), [seconds, setSec] = useState(5), [thick, setThick] = useState(''), [temp, setTemp] = useState(10), [err, setErr] = useState('')
  return <form class="own" onSubmit={e => { e.preventDefault(); if (!name.trim()) { setErr('Give it a name so you can find it later.'); return } const id = 'own-' + Date.now().toString(36); set({ touches: [...get().touches, { id, name: name.trim().slice(0, 60), room, mat, source, seconds, temp: source === 'fixed' ? temp : undefined, thickness: thick === 'fluid' ? .001 : thick ? Number(thick) : undefined, backing: thick === 'fluid' ? 'water' : undefined, sleeve: true, perDay: 1 }] }); done(); go('home/' + id) }}>
    <label class="field grow"><span>Name</span><input value={name} maxLength={60} onInput={e => setName(e.currentTarget.value)} placeholder="Greenhouse door bolt" /></label>
    <Pick label="Made of" value={mat} options={MATERIALS.map(m => [m.id, m.name])} onChange={setMat} /><Pick label="Thickness" value={thick} options={SOLID} onChange={setThick} /><Pick label="How cold it is" value={source} options={Object.entries(SOURCE_LABEL) as [Source, string][]} onChange={setSource} />
    {source === 'fixed' ? <Num label="Measured" value={Math.round(toUnit(temp))} min={Math.round(toUnit(-40))} max={Math.round(toUnit(45))} suffix={'°' + get().unit} onChange={v => setTemp(fromUnit(v))} /> : null}
    <Num label="Held for" value={seconds} min={1} max={300} suffix="s" onChange={setSec} /><Pick label="Where" value={room} options={ROOMS.map(r => [r, r])} onChange={setRoom} /><button class="btn">Add and look</button>{err ? <p class="err" role="alert">{err}</p> : null}</form>
}

export function ThingView({ id }: { id: string }) {
  const s = useStore(), d = derive(s), t = s.touches.find(x => x.id === id), [cover, setCover] = useState('none')
  if (!t) return <Head title="That thing is not on your list."><p><a href="#/home">Back to your things</a></p></Head>
  const cy = Math.max(1, d.dc.cycle), a = assess(t, s.climate, T0[s.hands], d.touch, d.dc.day, cy, cover), bare = assess(t, s.climate, T0[s.hands], d.touch, d.dc.day, cy)
  return <><p class="back"><a href="#/home">All things</a></p>
    <section class="answer"><h1>{t.name}</h1><div class="answer-side"><p>It sits at {degU(a.tObj)}. Hold it {cover === 'none' ? 'with a bare hand' : `through ${/^i/i.test(COVERS[cover].name) ? 'an' : 'a'} ${COVERS[cover].name.toLowerCase()}`} for {plural(t.seconds, 'second')} and a typical fingertip falls to <b>{degU(a.contact)}</b>. Most hands land between {deg(a.lo)} and {deg(a.hi)}.</p><p><Mark level={a.level} /> <span class="dim">{Math.round(a.p * 100)}% chance today</span></p></div></section>
    <Curve t={t} cover={cover} />
    <section class="cols"><div class="c7"><Choice label="Put something in between" name="cover" value={cover} options={Object.values(COVERS).map(c => [c.id, c.name])} onChange={setCover} />
      <p class="dim">{COVERS[cover].hint || (bare.level === 'fine' ? 'A bare hand should be fine today.' : 'Try a cover to see the curve flatten.')} Cover values are estimates from thickness and material, not tests of a particular glove. Damp gloves protect far less.</p></div>
      <div class="c5 fields"><Num label="Held for" value={t.seconds} min={1} max={300} suffix="s" onChange={v => upd(id, { seconds: v })} /><Pick label="Made of" value={t.mat} options={MATERIALS.map(m => [m.id, m.name])} onChange={v => upd(id, { mat: v })} /><Pick label="How cold it is" value={t.source} options={Object.entries(SOURCE_LABEL) as [Source, string][]} onChange={v => upd(id, { source: v, temp: v === 'fixed' ? tempOf(t, s.climate) : t.temp })} />{t.source === 'fixed' ? <Num label="Measured" value={Math.round(toUnit(t.temp ?? 10))} min={-40} max={113} suffix={'°' + s.unit} onChange={v => upd(id, { temp: fromUnit(v) })} /> : null}
        <p class="row"><a class="btn ghost" href={`#/log/${id}`}>Log how it felt</a><button class="link" onClick={() => { set({ touches: s.touches.filter(x => x.id !== id) }); go('home') }}>Remove from my list</button></p></div></section></>
}
function Curve({ t, cover }: { t: Touch; cover: string }) {
  const s = useStore(), d = derive(s), [ref, w] = useWidth<HTMLDivElement>(1200), [hx, setHx] = useState<number | null>(null), H = w < 700 ? 300 : 400, L = 48, R = w < 700 ? 8 : 150, top = 12, bot = 34, span = Math.max(10, t.seconds * 1.6)
  const tObj = tempOf(t, s.climate), t0 = T0[s.hands], bare = useMemo(() => typicalCurve(t, tObj, t0, 'none', span), [t, tObj, t0]), cov = useMemo(() => cover === 'none' ? null : typicalCurve(t, tObj, t0, cover, span), [t, tObj, t0, cover])
  const lo = Math.min(4, Math.floor(bare.min) - 1), hi = 35, x = (q: number) => L + q / span * (w - L - R), y = (q: number) => top + (hi - q) / (hi - lo) * (H - top - bot)
  const path = (r: typeof bare) => 'M' + Array.from({ length: 121 }, (_, i) => { const q = span * (i / 120) ** 1.7; return `${x(q).toFixed(1)} ${y(r.at(q)).toFixed(1)}` }).join('L')
  const end = (r: typeof bare) => r.at(span), step = span > 120 ? 60 : span > 40 ? 20 : span > 16 ? 5 : 2, at = hx === null ? null : Math.max(0, Math.min(span, (hx - L) / (w - L - R) * span)), main = cov ?? bare
  return <div class="chart" ref={ref}><svg width={w} height={H} role="img" aria-label={`Fingertip temperature over ${Math.round(span)} seconds. Bare hand ends at ${degU(end(bare))}${cov ? `, covered at ${degU(end(cov))}` : ''}. Your line is ${degU(d.band.mid)}.`} onPointerMove={e => setHx(e.clientX - ref.current!.getBoundingClientRect().left)} onPointerLeave={() => setHx(null)}>
    <rect x={L} y={y(d.band.mid)} width={w - L - R} height={Math.max(0, y(lo) - y(d.band.mid))} class="under" /><rect x={L} y={y(d.band.hi)} width={w - L - R} height={y(d.band.lo) - y(d.band.hi)} class="unsure" />
    {[5, 10, 15, 20, 25, 30].filter(q => q > lo).map(q => <g><line x1={L} x2={w - R} y1={y(q)} y2={y(q)} class="grid" /><text x={0} y={y(q) + 4} class="tick">{Math.round(toUnit(q))}°</text></g>)}
    {Array.from({ length: Math.floor(span / step) + 1 }, (_, i) => <text x={x(i * step)} y={H - 8} class="tick mid">{i * step}{i === 0 ? ' s' : ''}</text>)}
    <line x1={x(t.seconds)} x2={x(t.seconds)} y1={top} y2={H - bot} class="stop" /><text x={x(t.seconds) + 6} y={top + 12} class="tick">you let go</text>
    <line x1={L} x2={w - R} y1={y(d.band.mid)} y2={y(d.band.mid)} class="yarn" />
    <path d={path(bare)} class={`curve bare ${cov ? 'back' : ''}`} />{cov ? <path d={path(cov)} class="curve cov" /> : null}
    {R > 100 ? <><text x={w - R + 10} y={y(end(bare)) + 5} class="end">Bare hand</text>{cov ? <text x={w - R + 10} y={y(end(cov)) + 5} class="end">{COVERS[cover].name}</text> : null}{Math.abs(y(d.band.mid) - y(end(bare))) > 16 && (!cov || Math.abs(y(d.band.mid) - y(end(cov))) > 16) ? <text x={w - R + 10} y={y(d.band.mid) + 5} class="end">Your line</text> : null}</> : null}
    {at !== null ? <g class="cross"><line x1={x(at)} x2={x(at)} y1={top} y2={H - bot} /><circle cx={x(at)} cy={y(main.at(at))} r="5" /></g> : null}
  </svg><p class="readout">{at !== null ? <>After {at.toFixed(at < 10 ? 1 : 0)} s: {deg(bare.at(at))} bare{cov ? `, ${deg(cov.at(at))} with ${COVERS[cover].name.toLowerCase()}` : ''}</> : <>Move along the curve to read it. The shaded strip is where your line could be today.</>}</p></div>
}
