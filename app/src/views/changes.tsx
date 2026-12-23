import { derive, get, set, useStore } from '../store.ts'
import { Empty, Mark, deg, plural, useMedia, words } from '../ui.tsx'
import { Knit, Knitted } from '../knit.tsx'
import { shapeFor } from '../shapes.ts'

import { dye } from '../cloth.ts'
const ROWS = 26
export function Changes() {
  const s = useStore(), d = derive(s), narrow = useMedia('(max-width: 760px)'), by = (id: string) => d.risky.filter(a => d.plan.assigned[a.touch.id] === id).sort((a, b) => a.contact - b.contact), left = d.risky.filter(a => d.after[a.touch.id].level !== 'fine' && !d.plan.assigned[a.touch.id]), partly = d.risky.filter(a => d.plan.assigned[a.touch.id] && d.after[a.touch.id].level !== 'fine')
  const rest = d.fixes.filter(f => !d.plan.chosen.includes(f)), ex = s.excluded, handled = d.risky.length - left.length, isDone = (id: string) => s.done.includes(id), doneN = d.plan.chosen.filter(f => isDone(f.id)).length
  const toggle = (id: string) => set({ done: get().done.includes(id) ? get().done.filter(x => x !== id) : [...get().done, id] })
  if (!d.risky.length) return <Empty title="Nothing to change today" shape="walk"><p>Everything on your list stays above your line with bare hands. Look again after your next infusion.</p><p class="row"><a class="btn" href="#/when">See what is easy now</a></p></Empty>
  // Each change owns a stretch of cloth, one strip per touch it covers. Tick it and that stretch is dyed again.
  const parts = d.plan.chosen.map(f => ({ f, l: by(f.id) })), strips = parts.flatMap(p => p.l.map(a => ({ a, id: p.f.id }))), K = narrow ? 3 : Math.max(3, Math.round(110 / Math.max(1, strips.length)))
  const temp = (x: typeof strips[number]) => isDone(x.id) ? d.after[x.a.touch.id].contact : x.a.contact
  return <><header class="bar"><h1>{plural(d.plan.chosen.length, 'change')} for {plural(handled, 'cold touch', 'cold touches')}</h1><p>{doneN === d.plan.chosen.length ? 'All in place. Your cloth is warm.' : doneN ? `${doneN} in place. Tick the rest as you set them up.` : 'The least effort we could find. Tick each one as you set it up.'}</p></header>
    <div class="bleed fixcloth noprint">{strips.length ? <Knit class="lead" cols={strips.length * K} rows={ROWS} at={(c, r) => { const x = strips[Math.min(strips.length - 1, Math.floor(c / K))], t = temp(x); return dye(t + (ROWS / 2 - r) * .06, d.band.mid) }} dep={strips.map(x => temp(x).toFixed(1)).join()} ms={1000} /> : null}</div>
    <ol class="fixes" style={{ gridTemplateColumns: parts.map(p => `minmax(210px, ${p.l.length}fr)`).join(' ') }}>{parts.map(({ f, l }) => <li class={isDone(f.id) ? 'done' : ''}><label class="tick-row"><input type="checkbox" checked={isDone(f.id)} onChange={() => toggle(f.id)} /><span class="sr">Done: </span><h2>{f.name}</h2></label><p>{words(f.how)}</p><ul class="covers">{l.map(a => <li><Knitted shape={shapeFor(a.touch.id, a.touch.name)} color={dye(isDone(f.id) ? d.after[a.touch.id].contact : a.contact, d.band.mid)} /><a href={`#/home/${a.touch.id}`}>{a.touch.name}</a> <span>{deg(a.contact)} to {deg(d.after[a.touch.id].contact)}</span></li>)}</ul><button class="link noprint" onClick={() => set({ excluded: [...ex, f.id] })}>Not for me</button></li>)}</ol>
    {ex.length ? <p class="noprint note">{plural(ex.length, 'idea')} ruled out, so this is the next best plan. <button class="link" onClick={() => set({ excluded: [] })}>Bring them back</button></p> : null}
    {left.length || partly.length ? <section class="hand"><h2>Better handed to someone else</h2><p>No cover we know keeps these clear of your line for as long as you hold them. Hold them for less time, or ask for help.</p><ul class="objs">{[...left, ...partly].map(a => <li><a href={`#/home/${a.touch.id}`}><Knitted shape={shapeFor(a.touch.id, a.touch.name)} color={dye(d.after[a.touch.id].contact, d.band.mid)} />{a.touch.name}</a> <Mark level={d.after[a.touch.id].level} /></li>)}</ul></section> : null}
    <section class="takeaway noprint"><h2>Take it off the screen</h2><div><a class="btn" href="#/tags">Make tags for the fridge and doors</a><button class="btn ghost" onClick={() => print()}>Print this list</button><a class="btn ghost" href="#/card/make">Make a card for a helper</a></div></section>
    {rest.length ? <details class="noprint"><summary>Other things that would help</summary><ul class="plain">{rest.map(f => <li>{f.name}</li>)}</ul></details> : null}</>
}

