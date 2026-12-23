import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { Cloth, dye, css } from '../cloth.ts'
import { bandAt } from '../engine/line.ts'
import { LIBRARY, typicalCurve, type Touch } from '../engine/home.ts'
import { deriveFresh, get, sampleState, set, useStore } from '../store.ts'
import { deg, degU, go } from '../ui.tsx'
import ev from '../data/evidence.json'

const pick = (id: string, short: string) => ({ ...LIBRARY.find(t => t.id === id)!, short })
const SIX: (Touch & { short: string })[] = [pick('can', 'Soda can'), pick('fridge-shelf', 'Steel shelf'), pick('jar', 'Glass jar'), pick('milk', 'Milk bottle'), pick('wooden-spoon', 'Wooden spoon'), pick('juice-carton', 'Carton')]
const T_ALL = 4, HOLD = 10, ROWS = 44, GROUND = '#dde5ea'
const CURVES = SIX.map(t => typicalCurve(t, T_ALL, 30, 'none', HOLD))
const colsFor = () => innerWidth < 700 ? 36 : innerWidth > 1700 ? 108 : 84
const spell = (n: number) => ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'][n] ?? String(n)
export function loadSample() { set(sampleState(get().unit)); go('today') }

export function Landing() {
  const s = useStore(), cv = useRef<HTMLCanvasElement>(null), cloth = useRef<Cloth | null>(null), story = useRef<HTMLElement>(null)
  const [line, setLine] = useState(21), [sec, setSec] = useState(HOLD), [alone, setAlone] = useState<number | null>(null), [scene, setScene] = useState(0), [noGl, setNoGl] = useState(false)
  const demo = useMemo(() => { const p = sampleState(), d = deriveFresh(p); return { p, d } }, [])
  const sorted = useMemo(() => [...demo.d.list].sort((a, b) => a.contact - b.contact), [demo])
  const below = sorted.filter(a => a.contact < demo.d.band.mid).length, belowAfter = sorted.filter(a => demo.d.after[a.touch.id].contact < demo.d.band.mid).length
  // six touches at once: every row of stitches is a moment, top to bottom, zero to ten seconds
  const paintTouch = (upTo: number, ln: number, only: number | null, ms: number) => { const cols = colsFor(), w = cols / 6
    cloth.current?.paint(cols, ROWS, (c, r) => { const i = Math.min(5, Math.floor(c / w)), t = r / (ROWS * .78) * HOLD; if (only !== null && only !== i) return dye(30, ln); return dye(t <= upTo ? CURVES[i].at(Math.min(HOLD, t)) : 30, ln) }, ms, edgeOf(0)) }
  const edgeOf = (k: number) => innerWidth < 700 ? [.66, .52, .5, .56][k] : [.585, .5, .5, .5][k]
  useEffect(() => { const c = new Cloth(cv.current!, GROUND); cloth.current = c; setNoGl(!c.ok); paintTouch(HOLD, line, null, 0); return () => c.destroy() }, [])
  // press and hold: real seconds
  const holding = useRef<{ i: number | null; t0: number; raf: number } | null>(null)
  const press = (i: number | null) => { if (holding.current) return; const h = { i, t0: performance.now(), raf: 0 }; holding.current = h; setAlone(i); setSec(0); paintTouch(0, lineRef.current, i, 0)
    const f = (n: number) => { const t = Math.min(HOLD, (n - h.t0) / 1000); setSec(t); paintTouch(t, lineRef.current, i, 0); if (t < HOLD && holding.current === h) h.raf = requestAnimationFrame(f) }; h.raf = requestAnimationFrame(f) }
  const release = () => { const h = holding.current; if (!h) return; cancelAnimationFrame(h.raf); holding.current = null }
  const reset = () => { release(); setAlone(null); setSec(HOLD); paintTouch(HOLD, lineRef.current, null, 500) }
  const lineRef = useRef(line); lineRef.current = line
  useEffect(() => { if (scene === 0 && !holding.current) paintTouch(sec, line, alone, 120) }, [line])
  useEffect(() => { addEventListener('pointerup', release); addEventListener('blur', release); return () => { removeEventListener('pointerup', release); removeEventListener('blur', release) } }, [])
  // scroll picks the scene; the page itself scrolls normally
  useEffect(() => { const f = () => { if (!story.current) return; const b = story.current.getBoundingClientRect(), k = Math.max(0, Math.min(3, Math.floor((-b.top + innerHeight * .45) / innerHeight))); setScene(k) }; f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f) }, [])
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; if (scene === 0) return } release()
    const c = cloth.current!, cols = colsFor(), d = demo.d
    if (scene === 0) { setAlone(null); setSec(HOLD); paintTouch(HOLD, line, null, 800) }
    if (scene === 1) { const mids = Array.from({ length: 8 }, (_, cy) => Array.from({ length: 14 }, (_, k) => bandAt(d.touch, k + 1, cy + 1).mid)); const W = innerWidth < 700 ? 28 : innerWidth > 1700 ? 112 : 84, per = 5; c.paint(W, 8 * per, (x, r) => { return blanket(mids[Math.min(7, Math.floor(r / per))][Math.floor(x / (W / 14))]) }, 1100, edgeOf(1)) }
    if (scene >= 2) { const n = sorted.length, W = Math.max(n, Math.round(cols / n) * n), w = W / n
      c.paint(W, ROWS, x => { const a = sorted[Math.min(n - 1, Math.floor(x / w))]; return dye(scene === 3 ? d.after[a.touch.id].contact : a.contact, d.band.mid) }, 1100, edgeOf(scene)) }
  }, [scene])
  const now = (i: number) => alone !== null && alone !== i ? 30 : CURVES[i].at(sec)
  return <div class="land">
    <section class="story" ref={story}><div class="stage">
      <canvas ref={cv} aria-hidden="true" />{noGl ? <div class="noweave" aria-hidden="true">{SIX.map((_, i) => <i style={{ background: `linear-gradient(${[0, 1, 2, 4, 7, 10].map(t => css(dye(CURVES[i].at(t), line))).join(',')})` }} />)}</div> : null}
      <div class={`scene s0 ${scene === 0 ? 'on' : ''}`} inert={scene !== 0}>
        <h1>Everything here is {degU(T_ALL)}. Only some of it bites.</h1>
        <div class="open"><p>On oxaliplatin, a common chemotherapy, touching something cold can bring on pins and needles, burning or pain. What matters is not how cold a thing is but how fast it takes heat from your fingertip. Lukewarm works that out for everything you touch.</p>
          <div class="lineset"><label for="ln">Below your line, it bites. Yours might be <output>{degU(line)}</output></label><input id="ln" type="range" min="12" max="28" step=".5" value={line} onInput={e => setLine(Number(e.currentTarget.value))} /></div>
          <div class="cta"><button class="btn big" onClick={loadSample}>Try it with a sample person</button><a href="#/start">Set it up for me</a></div></div>
        <div class="six" role="group" aria-label="Press and hold to touch">{SIX.map((t, i) => { const T = now(i); return <button class={T < line ? 'bit' : ''} aria-label={`Touch the ${t.short.toLowerCase()}. Fingertip after ${HOLD} seconds: ${degU(CURVES[i].at(HOLD))}`} onPointerDown={e => { e.preventDefault(); release(); press(i) }} onKeyDown={e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); release(); press(i) } }} onKeyUp={release} onContextMenu={e => e.preventDefault()}><b>{deg(T)}</b><span>{t.short}</span></button> })}</div>
        <p class="timer" aria-live="off">{alone === null ? `Fingertip temperature after ${HOLD} seconds of holding each one. Press and hold one to feel the difference.` : `${SIX[alone].short}, ${sec.toFixed(1)} seconds`} {alone !== null ? <button class="link" onClick={reset}>Show all six</button> : null}</p>
      </div>
      <div class={`scene ${scene === 1 ? 'on' : ''}`} inert={scene !== 1}><h2>The line moves. It climbs after every infusion, peaks near day three, then sinks.</h2><p>Each stripe is one treatment cycle, each block a day. The deeper the blue, the warmer a thing has to be before you can touch it. The app starts from published trial results and bends to fit what you log.</p>
        <div class="ticks" style={{ '--n': 14 }}>{Array.from({ length: 14 }, (_, i) => <span class={i % 3 === 2 || i === 0 || i === 13 ? '' : 'hide'}>{i ? i + 1 : <><em>Day </em>1</>}</span>)}</div></div>
      <div class={`scene ${scene === 2 ? 'on' : ''}`} inert={scene !== 2}><h2>On day three, {below} of {sorted.length} ordinary things in this home fall below it.</h2><p>Every column is something our sample person touches: the shelf, the keys, the step railing, the first cold water from the tap.</p><div class="ends"><span>Coldest to touch: {sorted[0].touch.name.toLowerCase()}, {deg(sorted[0].contact)}</span><span>Warmest: {sorted[sorted.length - 1].touch.name.toLowerCase()}, {deg(sorted[sorted.length - 1].contact)}</span></div></div>
      <div class={`scene ${scene === 3 ? 'on' : ''}`} inert={scene !== 3}><h2>{spell(demo.d.plan.chosen.length)} small changes lift {belowAfter ? `${below - belowAfter} of those ${below}` : `all ${below}`} back above it.</h2><ol class="lifts">{demo.d.plan.chosen.map(f => <li>{f.name}</li>)}</ol></div>
    </div></section>
    <section class="after"><h2>Winter is long. Chemo makes it longer. Keep your hands in it.</h2>
      <div class="rows">
        <a href={s.ready ? '#/today' : '#/start'}><b>Today</b><span>Where your line sits this morning, and what in your day falls under it.</span></a>
        <a href={s.ready ? '#/changes' : '#/start'}><b>Changes</b><span>The fewest gloves, sleeves and habits that cover the most touches. Print it for whoever helps you.</span></a>
        <a href={s.ready ? '#/out' : '#/start'}><b>Going out</b><span>Which hour to leave, and the minute your fingers would give out.</span></a>
        <a href={s.ready ? '#/when' : '#/start'}><b>When can I?</b><span>The day ice cream, a cold drink or bare hands will probably be fine again. Put it in your calendar.</span></a>
        <a href={s.ready ? '#/tags' : '#/start'}><b>Tags</b><span>Printed reminders for the fridge, the tap and the front door, with the day they can come down.</span></a>
        <a href={s.ready ? '#/blanket' : '#/start'}><b>Blanket</b><span>Your whole treatment, knitted day by day from what you log.</span></a></div>
      <div class="proof"><p class="huge">{ev.touch.physics.withinMiddleHalf} of {ev.touch.physics.n}</p><p>cooling times from a laboratory study of 1,655 real fingertip touches landed inside the range of the middle half of volunteers, for materials our model had never seen. A formula fitted to the same data managed {ev.touch.regression.withinMiddleHalf}. <a href="#/evidence">See the tests, including what we could not test</a></p></div>
      <div class="cta"><button class="btn big" onClick={loadSample}>Try it with a sample person</button><a href="#/start">Set it up for me</a></div>
    </section></div>
}
// the blanket shows how demanding the day is, so a higher line means deeper blue
export const blanket = (line: number) => dye(20.5 - (line - 15.5) * 1.55, 17.6)
