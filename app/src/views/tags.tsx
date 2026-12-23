import { useState } from 'preact/hooks'
import { addDays, derive, parse, today, tempsFor, useStore } from '../store.ts'
import { easyFrom } from '../engine/when.ts'
import { Empty, dateName, plural } from '../ui.tsx'
import { Icon, knitImage } from '../knit.tsx'
import { dye } from '../cloth.ts'
import type { Assessed } from '../engine/home.ts'
interface Tag { id: string; where: string; say: string; shape: string; for: (a: Assessed) => boolean }
// Where a reminder has to hang to be seen in time: on the thing you reach for first, not on the thing that bites.
const TAGS: Tag[] = [
  { id: 'fridge', where: 'Fridge door', say: 'Gloves before you open me', shape: 'walk', for: a => a.touch.room === 'Kitchen' && ['fridge', 'freezer'].includes(a.touch.source) },
  { id: 'door', where: 'Inside of the front door', say: 'Gloves on before you go out', shape: 'glove', for: a => ['Front door', 'Out and about'].includes(a.touch.room) },
  { id: 'car', where: 'Car keys', say: 'Gloves on. Then the car.', shape: 'wheel', for: a => a.touch.room === 'Car' },
  { id: 'sink', where: 'Kitchen tap', say: 'Run me lukewarm first', shape: 'hand-wash', for: a => a.touch.source === 'tap' && a.touch.room === 'Kitchen' },
  { id: 'basin', where: 'Bathroom tap', say: 'Run me lukewarm first', shape: 'hand-wash', for: a => a.touch.source === 'tap' && a.touch.room !== 'Kitchen' },
  { id: 'glass', where: 'Shelf with the glasses', say: 'Not cold. Not today.', shape: 'glass', for: () => false },
]
export function Tags() {
  const s = useStore(), d = derive(s), cy = Math.max(1, d.dc.cycle), start = d.dc.cycle ? addDays(today(), 1 - d.dc.day) : s.firstDate, len = Math.max(s.everyDays, d.dc.day)
  const made = TAGS.map(t => { const l = d.risky.filter(t.for), days = l.map(a => easyFrom(d.touch, tempsFor(s, a.touch), cy, len, s.teamDays).day), sip = easyFrom(d.sip, [4], cy, len, s.teamDays), end = t.id === 'glass' ? sip.day : days.some(x => x === null) ? null : Math.max(...days as number[]); return { ...t, n: l.length, on: t.id === 'glass' ? (sip.day ?? 99) > d.dc.day : l.length > 0, until: end === null || end <= d.dc.day ? null : addDays(start, end - 2) } }).filter(t => t.on)
  const [off, setOff] = useState<string[]>([]), use = made.filter(t => !off.includes(t.id)), band = knitImage('tag', 900, 120, 60, 10, (x, y) => dye(y < 4 ? 14 + (x % 5) * .5 : 27, 21))
  if (!made.length) return <Empty title="No tags needed today" shape="walk"><p>Nothing on your list is likely to bite right now. Come back after your next infusion.</p><p class="row"><a class="btn" href="#/today">Back to today</a></p></Empty>
  return <><header class="bar noprint"><h1>Tags for the house</h1><p>A bad week is a hard time to remember rules. Print these, cut along the lines and hang each one where your hand goes first. They never name your illness.</p></header>
    <div class="tagsheet">{use.map(t => <article class="tag">{band ? <img src={band} alt="" /> : null}<i class="hole" /><Icon shape={t.shape} size={54} /><h2>{t.say}</h2><p>{t.until ? `Until about ${dateName(parse(t.until))}` : 'Until the next check'}</p><button class="link noprint" onClick={() => setOff([...off, t.id])} aria-label={`Leave out the tag for: ${t.where}`}>Leave out</button><em>{t.where}</em></article>)}</div>
    <p class="row noprint under"><button class="btn big" disabled={!use.length} onClick={() => print()}>Print {plural(use.length, 'tag')}</button>{off.length ? <button class="link" onClick={() => setOff([])}>Bring back all tags</button> : null}<span class="dim">Two to a row on letter or A4 paper. Dates are estimates; check them after your next infusion.</span></p></>
}
