import { useEffect, useMemo, useState } from 'preact/hooks'
import { act, addDays, derive, infusions, parse, T0, today, useStore } from '../store.ts'
import { easyFrom, wishTemps, WISHES } from '../engine/when.ts'
import { LIBRARY } from '../engine/home.ts'
import { NAME, THE, WALK, standing, zoneOf } from '../place.ts'
import type { Zone } from '../world/rooms.ts'
import { Thermometer, useHeld, useHome } from '../house.tsx'
import { dateName, deg, degU, plural } from '../ui.tsx'
import { SampleNote } from '../main.tsx'

export function Porch({ start }: { start: () => void }) {
  const { d, mine } = useHome(), s = useStore(), t = LIBRARY.find(x => x.id === 'front-door')!, [on, setOn] = useState(false), q = useHeld(t, on, 'none', 8), left = q.now > 0
  return <div class="porch"><div class="porch-say" data-solid><h1>After chemo, a door handle can sting.</h1><p>Oxaliplatin can make cold hurt your hands and throat. Lukewarm walks through your home and shows what to be careful with today, and what makes it easier.</p>
    <p class="row">{mine ? <a class="btn big" href="#/living">Come in</a> : <button class="btn big" onClick={start}>Come in and look around</button>}<a class="btn big pale" href="#/start">{s.ready && !s.sample ? 'Set up again' : 'Set up my home'}</a></p></div>
    <div class="handle" data-solid><button class="holdbtn" aria-pressed={on} onPointerDown={e => { e.preventDefault(); (e.currentTarget as HTMLElement).focus(); setOn(true) }} onPointerUp={() => setOn(false)} onPointerLeave={() => setOn(false)} onPointerCancel={() => setOn(false)} onContextMenu={e => e.preventDefault()} onKeyDown={e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); setOn(true) } }} onKeyUp={() => setOn(false)} onBlur={() => setOn(false)}><i style={{ '--k': `${Math.min(1, q.now / 8) * 100}%` }} /><b class="deg">{deg(left ? q.temp : q.rest)}</b><span>{on ? `your fingertip, ${q.now.toFixed(1)} s` : 'Hold the door handle'}</span></button>
      <p aria-live="polite">{left ? q.temp < q.line ? `Below ${deg(q.line)}: it would sting${mine ? '' : ' for our sample person'}.` : 'Still fine.' : `The metal is at ${degU(d.list.find(a => a.touch.id === 'front-door')?.tObj ?? -6)}. See how fast it takes your warmth.`}</p></div>
    <p class="fine" data-solid>A planning aid, not medical advice. Not tested with patients. Your care team comes first. <a href="#/evidence">How we know</a></p></div>
}

export function Walk({ zone, check }: { zone: Zone; check?: boolean }) {
  const s = useStore(), d = derive(s), n = (z: Zone) => s.touches.filter(t => zoneOf(t) === z).map(t => standing(s, d, d.list.find(a => a.touch.id === t.id)!)).filter(a => a.contact < d.band.mid).length
  return <nav class="walk" aria-label="Rooms" data-solid>{WALK.map(z => { const k = n(z); return <a href={`#/${check ? 'checkin/' : ''}${z}`} class={`arch r-${z}`} aria-current={z === zone ? 'page' : undefined} aria-label={`${NAME[z]}${check ? '' : k ? `, ${plural(k, 'thing')} would sting` : ', all clear'}`}><i aria-hidden="true">{!check && k ? <em>{k}</em> : null}</i><span>{z === 'living' ? 'Living' : z === 'bath' ? 'Bath' : NAME[z]}</span></a> })}</nav>
}

/** What a returning person should do next, most useful first. */
export function useNext(): { say: string; more: string; label: string; to: string } {
  const s = useStore(), d = derive(s); return useMemo(() => {
    const n = d.plan.chosen.filter(f => !s.done.includes(f.id)).length, logged = s.logs.some(l => l.date === today()), next = infusions(s).find(x => x > today()), left = d.list.filter(a => standing(s, d, a).contact < d.band.mid).length
    if (d.dc.cycle === 0) return n ? { say: 'Get the house ready first', more: `Your first infusion is on ${dateName(parse(s.firstDate))}. The frost shows what day 3 is likely to bring.`, label: plural(n, 'thing') + ' to put in place', to: 'ready' } : { say: 'The house is ready', more: `Your first infusion is on ${dateName(parse(s.firstDate))}.`, label: 'Pack for the day', to: 'ready' }
    if (n) return { say: `${plural(left, 'thing')} would sting today`, more: `${plural(n, 'small change')} would clear ${left - d.list.filter(a => d.after[a.touch.id].contact < d.band.mid).length} of them. Each number is how cold a fingertip gets from a normal touch; frost marks the ones that would sting.`, label: 'Get the house ready', to: 'ready' }
    if (!logged) return { say: left ? `${plural(left, 'thing')} left to watch` : 'Nothing here would sting now', more: 'Your changes are in place. Tell Lukewarm how today went and it learns your line.', label: 'How was today?', to: 'checkin/kitchen' }
    if (next && Math.round((parse(next).getTime() - parse(today()).getTime()) / 864e5) <= 2) return { say: 'Next infusion is close', more: `It is on ${dateName(parse(next))}. Cold will bite more again after it.`, label: 'Get the house ready', to: 'ready' }
    const start = addDays(today(), 1 - d.dc.day), w = WISHES.map(w => ({ w, a: easyFrom(d[w.channel], wishTemps(w, s.climate, T0[s.hands]), d.dc.cycle, Math.max(s.everyDays, d.dc.day), s.teamDays) })).filter(x => x.a.day && x.a.day > d.dc.day).sort((a, b) => a.a.day! - b.a.day!)[0]
    return { say: 'You are set for today', more: w ? `Next to ease: ${w.w.short.toLowerCase()}, probably from ${dateName(parse(addDays(start, w.a.day! - 1)))}.` : 'Checked in, with the changes in place.', label: 'When can I?', to: 'when' }
  }, [s, d])
}
export function Room({ zone }: { zone: Zone }) {
  const s = useStore(), d = derive(s), next = useNext(), [all, setAll] = useState(false); useEffect(() => setAll(false), [zone])
  const list = s.touches.filter(t => zoneOf(t) === zone).map(t => ({ t, a: standing(s, d, d.list.find(a => a.touch.id === t.id)!) })).sort((a, b) => a.a.contact - b.a.contact), cold = list.filter(x => x.a.contact < d.band.mid)
  const mine = d.plan.chosen.filter(f => list.some(x => d.plan.assigned[x.t.id] === f.id)), open = mine.filter(f => !s.done.includes(f.id)), toggle = (id: string, name: string) => s.done.includes(id) ? act('Taken away.', { done: s.done.filter(x => x !== id) }) : act(`${name.split(' ').slice(0, 3).join(' ')} in place.`, { done: [...s.done, id] }), live = zone === 'living'
  const say = live ? next.say : cold.length ? `${plural(cold.length, 'thing')} would sting ${THE[zone]}` : list.length ? `Nothing ${THE[zone]} would sting` : `Nothing listed ${THE[zone]}`
  return <><Thermometer list={list} line={d.band} />
    <div class="dock" data-solid>{s.sample ? <SampleNote /> : null}<h1>{say}</h1><p class="more">{live ? next.more : cold.length ? <>Coldest: <a href={`#/thing/${cold[0].t.id}`}>{cold[0].t.name.toLowerCase()}</a>, which takes a fingertip to {degU(cold[0].a.contact)}. Your line is near {deg(d.band.mid)}.</> : mine.length > open.length ? 'The changes are doing their job.' : mine.length ? 'It is close, though, so one change here is still worth making.' : 'Tap any label to look closer, or hold the thing itself.'}</p>
      {!live && mine.length ? <ul class="fixrow">{mine.map(f => { const on = s.done.includes(f.id), n = list.filter(x => d.plan.assigned[x.t.id] === f.id).length; return <li><button role="switch" aria-checked={on} onClick={() => toggle(f.id, f.name)}><i aria-hidden="true" /><span>{f.name}<small>{on ? 'in place' : `helps with ${n} here`}</small></span></button></li> })}</ul> : null}
      <p class="row">{live ? <a class="btn" href={`#/${next.to}`}>{next.label}</a> : zone === 'out' ? <a class="btn" href="#/trip">Plan a trip</a> : zone === 'kitchen' ? <a class="btn" href="#/drinks">Warm a drink</a> : zone === 'hall' ? <a class="btn" href="#/ready">{open.length ? 'All the changes' : 'Get ready'}</a> : null}{live && next.to.startsWith('checkin') ? null : <a class="btn pale" href={`#/checkin/${live ? 'kitchen' : zone}`}>How was today?</a>}{list.length ? <button class="btn pale" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Close the list' : 'List'}</button> : <a class="btn pale" href="#/things">Add things</a>}</p>
      {all ? <ul class="here">{list.map(({ t, a }) => <li><a href={`#/thing/${t.id}`}><b class={a.contact < d.band.mid ? 'cold' : ''}>{deg(a.contact)}</b>{t.name}</a></li>)}<li><a href="#/things">Everything in the house, or add something</a></li></ul> : null}</div></>
}
