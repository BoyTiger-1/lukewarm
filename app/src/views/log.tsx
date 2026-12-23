import { useState } from 'preact/hooks'
import { addDays, dayCycle, derive, get, set, T0, today, useStore, withFix, type Log } from '../store.ts'
import { assess, type Touch } from '../engine/home.ts'
import { Choice, Empty, Num, Pick, deg, degU, fromUnit, plural, toUnit, useTween } from '../ui.tsx'
import { HangChart, Icon, Knitted, useWool } from '../knit.tsx'
import { shapeFor } from '../shapes.ts'
import { dye, type RGB } from '../cloth.ts'

type Felt = 0 | 1 | 2
const DAYS: [string, string][] = ['0', '1', '2', '3', '4', '5', '6', '7'].map(x => [x, x === '0' ? 'Today' : x === '1' ? 'Yesterday' : `${x} days ago`])
const FELT: [Felt, string, string, RGB][] = [[0, 'Fine', 'Nothing unusual', dye(28, 21)], [1, 'It prickled', 'Tingling, pins and needles, numbness', dye(18, 21)], [2, 'It hurt', 'Pain, cramp or spasm', dye(10, 21)]]
export function LogView({ thing }: { thing?: string }) { return thing ? <One thing={thing} /> : <CheckIn /> }

/** One tap per object: fine, again: prickled, again: hurt, again: not touched. A day in ten seconds. */
function CheckIn() {
  const s = useStore(), d = derive(s), [when, setWhen] = useState('0'), [felt, setFelt] = useState<Record<string, Felt>>({}), [saved, setSaved] = useState<{ before: number; n: number; ch: 'touch' | 'sip' } | null>(null), [more, setMore] = useState(false), wool = useWool()
  const date = addDays(today(), -Number(when)), dc = dayCycle(s, date), fixOf = (id: string) => { const f = d.plan.assigned[id]; return f && s.done.includes(f) ? f : null }, [bare, setBare] = useState(false)
  if (saved) return <Moved {...saved} again={() => { setSaved(null); setFelt({}) }} />
  const list = [...s.touches].sort((a, b) => b.perDay - a.perDay), shown = more ? list : list.slice(0, 14), next = (id: string) => setFelt(f => { const v = f[id], n = { ...f }; if (v === undefined) n[id] = 0; else if (v < 2) n[id] = (v + 1) as Felt; else delete n[id]; return n }), count = Object.keys(felt).length, covered = list.some(t => fixOf(t.id))
  const DRINK = 'drink', at = (t: Touch) => { const fix = bare ? null : fixOf(t.id); return fix ? withFix(s, t, fix, d.touch, dc.day, Math.max(1, dc.cycle)).contact : assess(t, s.climate, T0[s.hands], d.touch, dc.day, Math.max(1, dc.cycle)).contact }
  const save = () => { const t = Object.entries(felt), stamp = Date.now().toString(36), logs: Log[] = t.map(([id, v], i) => { const x = s.touches.find(q => q.id === id); return x ? { id: `l${stamp}${i}`, date, channel: 'touch', name: x.name, temp: +at(x).toFixed(1), felt: v } : { id: `l${stamp}${i}`, date, channel: 'sip', name: 'A drink from the fridge', temp: 4, felt: v } })
    const ch = logs.some(l => l.channel === 'touch') ? 'touch' as const : 'sip' as const; set({ logs: [...get().logs, ...logs] }); setSaved({ before: ch === 'touch' ? d.band.mid : d.sipBand.mid, n: logs.length, ch }) }
  const tile = (id: string, name: string, shape: string) => { const v = felt[id]; return <li><button class={v === undefined ? '' : 'on'} aria-label={`${name}: ${v === undefined ? 'not touched' : FELT[v][1].toLowerCase()}`} onClick={() => next(id)}><Knitted shape={shape} color={v === undefined ? wool.shade : FELT[v][3]} /><b>{v === undefined ? '' : v ? FELT[v][1].replace('It ', '') : 'fine'}</b><span>{name}</span></button></li> }
  return <><header class="bar"><h1>What did you touch?</h1><p>Tap once if it was fine, twice if it prickled, three times if it hurt. Skip the rest. Never touch something cold just to test yourself.</p></header>
    {dc.cycle === 0 ? <p class="note">That day is before your first infusion, so it cannot shape the line.</p> : null}
    <ul class="things check">{tile(DRINK, 'Drink from the fridge', 'glass')}{shown.map(t => tile(t.id, t.name, shapeFor(t.id, t.name)))}</ul>
    <p class="row under">{list.length > 14 ? <button class="link" onClick={() => setMore(!more)}>{more ? 'Show fewer' : `Show ${list.length - 14} more`}</button> : null}<a href={`#/log/${s.touches[0]?.id ?? 'any'}`}>Log one thing in detail</a></p>
    <div class="savebar"><Pick label="When" value={when} options={DAYS} onChange={setWhen} />{covered ? <Choice label="Your hands were" name="bare" value={bare ? 'bare' : 'as'} options={[['as', 'Covered, as planned'], ['bare', 'Bare']]} onChange={v => setBare(v === 'bare')} /> : null}<button class="btn big" disabled={!count || dc.cycle === 0} onClick={save}>{count ? `Save ${plural(count, 'touch', 'touches')}` : 'Tap what you touched'}</button></div>
    <p class="dim">Trouble breathing or swallowing is different. <a href="#/help">See what to do</a>.</p></>
}

function One({ thing }: { thing: string }) {
  const s = useStore(), d = derive(s), [ch, setCh] = useState<'touch' | 'sip'>('touch'), [id, setId] = useState(s.touches.some(t => t.id === thing) ? thing : s.touches[0]?.id ?? ''), [when, setWhen] = useState('0'), [drink, setDrink] = useState(8), [saved, setSaved] = useState<{ before: number; ch: 'touch' | 'sip' } | null>(null)
  const date = addDays(today(), -Number(when)), t = s.touches.find(x => x.id === id), dc = dayCycle(s, date), a = t ? assess(t, s.climate, T0[s.hands], d.touch, dc.day, Math.max(1, dc.cycle)) : null
  const save = (felt: Felt) => { const before = ch === 'touch' ? d.band.mid : d.sipBand.mid; set({ logs: [...get().logs, { id: 'l' + Date.now().toString(36), date, channel: ch, name: ch === 'touch' ? t!.name : 'A drink', temp: +(ch === 'touch' ? a!.contact : drink).toFixed(1), felt }] }); setSaved({ before, ch }) }
  if (saved) return <Moved {...saved} n={1} again={() => setSaved(null)} />
  if (!s.touches.length) return <Empty title="Your list is empty." shape="front-door"><p><a class="btn" href="#/home">Add a thing first</a></p></Empty>
  return <div class="one"><div class="one-side"><Knitted shape={ch === 'sip' ? 'glass' : shapeFor(id, t?.name)} color={ch === 'sip' ? dye(drink, d.sipBand.mid) : dye(a?.contact ?? 25, d.band.mid)} class="big" /><div class="fields"><Choice label="What was it" name="ch" value={ch} options={[['touch', 'Something I touched'], ['sip', 'Something I drank']]} onChange={setCh} />
      {ch === 'touch' ? <Pick label="Which thing" value={id} options={s.touches.map(x => [x.id, x.name])} onChange={setId} /> : <Num label="About how cold was it" value={Math.round(toUnit(drink))} min={Math.round(toUnit(0))} max={Math.round(toUnit(40))} suffix={'°' + s.unit} onChange={v => setDrink(fromUnit(v))} />}
      <Pick label="When" value={when} options={DAYS} onChange={setWhen} /><p class="dim">{ch === 'touch' && a ? <>We make that about {degU(a.contact)} at your fingertip, held bare for {t!.seconds} s.</> : ch === 'sip' ? 'Fridge-cold is about ' + degU(4) + ', cold tap water in winter about ' + degU(8) + '.' : ''}</p></div></div>
    <div class="one-main"><h1>How did it feel?</h1><div class="feel" role="group" aria-label="How it felt">{dc.cycle === 0 ? <p>That day is before your first infusion, so it cannot shape the line.</p> : FELT.map(([f, n, h, c]) => <button onClick={() => save(f)} disabled={ch === 'touch' && !t}><Knitted shape="tiles" color={c} class="patch" /><b>{n}</b><span>{h}</span></button>)}</div><p class="dim">Trouble breathing or swallowing is different. <a href="#/help">See what to do</a>.</p></div></div>
}

/** The line slides to where it now sits, over the same cloth as the Today page. */
function Moved({ before, ch, n, again }: { before: number; ch: 'touch' | 'sip'; n: number; again: () => void }) {
  const s = useStore(), d = derive(s), band = ch === 'touch' ? d.band : d.sipBand, after = band.mid, now = useTween(after, 1100), moved = Math.round(toUnit(after)) - Math.round(toUnit(before)), order = [...d.list].sort((a, b) => a.contact - b.contact), was = order.filter(a => a.contact < before).length, is = order.filter(a => a.contact < after).length, narrow = innerWidth < 760, bars = narrow ? order.slice(0, 12) : order
  return <><section class="now"><p class="where">Saved</p><h1>{moved ? <>Your {ch === 'touch' ? 'line' : 'swallowing line'} moved to <span class="fig">{deg(now)}</span></> : <>Your line held at <span class="fig">{deg(after)}</span></>}</h1><p>{moved ? `It was ${deg(before)}. ${moved > 0 ? 'You are more sensitive today than we thought' : 'You can stand a little more than we thought'}${ch === 'touch' && is !== was ? `, so ${is} things now bite where we had ${was}.` : '.'}` : `That fits what we already expected, which makes us a little surer of it.`} {n > 1 ? `Thank you for all ${n}.` : ''}</p><p class="row"><a class="btn" href="#/today">Back to today</a><button class="btn ghost" onClick={again}>Log another</button></p></section>
    {ch === 'touch' && order.length ? <section class="bleed band"><HangChart bars={bars.map(a => ({ key: a.touch.id, name: a.touch.name, to: a.contact }))} line={band} lo={Math.min(3, Math.floor(order[0].contact) - 1)} height={narrow ? 260 : 400} unit={t => deg(t)} label={`${is} of ${order.length} touches are below the new line.`} foot={i => <span title={bars[i].touch.name}><Icon shape={shapeFor(bars[i].touch.id, bars[i].touch.name)} size={narrow ? 20 : 26} /></span>} /></section> : null}</>
}
