import { derive, get, set, useStore } from '../store.ts'
import { Head, Mark, deg, plural, words } from '../ui.tsx'
export function Changes() {
  const s = useStore(), d = derive(s), by = (id: string) => d.risky.filter(a => d.plan.assigned[a.touch.id] === id), left = d.risky.filter(a => d.after[a.touch.id].level !== 'fine' && !d.plan.assigned[a.touch.id]), partly = d.risky.filter(a => d.plan.assigned[a.touch.id] && d.after[a.touch.id].level !== 'fine')
  const rest = d.fixes.filter(f => !d.plan.chosen.includes(f)), ex = s.excluded, handled = d.risky.length - left.length
  const toggle = (id: string) => set({ done: get().done.includes(id) ? get().done.filter(x => x !== id) : [...get().done, id] })
  return <><Head title={d.risky.length ? `${plural(d.plan.chosen.length, 'change')} for ${plural(handled, 'cold touch', 'cold touches')}` : 'Nothing to change today'}><p>We compared every combination of the fixes we know and kept the one that asks least of you. If something does not suit you, rule it out and we look again.</p></Head>
    <ol class="fixes">{d.plan.chosen.map(f => <li class={s.done.includes(f.id) ? 'done' : ''}><label class="tick-row"><input type="checkbox" checked={s.done.includes(f.id)} onChange={() => toggle(f.id)} /><span class="sr">Done: </span><h2>{f.name}</h2></label><div><p>{words(f.how)}</p><ul class="covers">{by(f.id).map(a => <li><a href={`#/home/${a.touch.id}`}>{a.touch.name}</a> <span>{deg(a.contact)} to {deg(d.after[a.touch.id].contact)}</span></li>)}</ul></div><button class="link noprint" onClick={() => set({ excluded: [...ex, f.id] })}>Not for me</button></li>)}</ol>
    {left.length || partly.length ? <section class="cols"><div class="c7"><h2>Still worth handing to someone else</h2><p class="dim">No cover we know keeps these clear of your line for as long as you hold them. Hold them for less time, or ask for help.</p><ul class="plain">{[...left, ...partly].map(a => <li><a href={`#/home/${a.touch.id}`}>{a.touch.name}</a> <Mark level={d.after[a.touch.id].level} /></li>)}</ul></div></section> : null}
    <p class="row noprint"><button class="btn" onClick={() => print()}>Print this list</button><a class="btn ghost" href="#/card/make">Make a card for a helper</a></p>
    {ex.length ? <p class="noprint dim">{plural(ex.length, 'idea')} ruled out. <button class="link" onClick={() => set({ excluded: [] })}>Bring them back</button></p> : null}
    {rest.length ? <details class="noprint"><summary>Other things that would help</summary><ul class="plain">{rest.map(f => <li>{f.name}</li>)}</ul></details> : null}</>
}
