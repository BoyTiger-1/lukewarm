// "When can I have ice cream again?" For each wish: the first day in this cycle when the chance of a reaction is low,
// or back to what it was before the infusion. The care team's own rule always wins over the estimate.
import { LIBRARY, contactTemps, tempOf, type Climate } from './home.ts'
import { chance, lineAt, pReact, type Channel, type Posterior } from './line.ts'
import { weightedQuantile } from './stats.ts'
export interface Wish { id: string; name: string; short: string; shape: string; channel: Channel; temp?: number; touch?: string }
// Mouth temperatures: a drink from the fridge is 4 C. Ice cream is served near -12 C but warms on the tongue, so we use -4 C. Our judgment.
export const WISHES: Wish[] = [
  { id: 'cold-drink', name: 'A drink from the fridge', short: 'Fridge-cold drink', shape: 'glass', channel: 'sip', temp: 4 },
  { id: 'tap-water', name: 'Cold tap water', short: 'Cold tap water', shape: 'hand-wash', channel: 'sip', temp: 8 },
  { id: 'icecream', name: 'Ice cream', short: 'Ice cream', shape: 'icecream', channel: 'sip', temp: -4 },
  { id: 'iced', name: 'A drink with ice', short: 'Drink with ice', shape: 'mug', channel: 'sip', temp: 0 },
  { id: 'can', name: 'Holding a cold can bare-handed', short: 'Hold a cold can', shape: 'can', channel: 'touch', touch: 'can' },
  { id: 'fridge-shelf', name: 'Reaching into the fridge bare-handed', short: 'Reach in the fridge', shape: 'fridge-shelf', channel: 'touch', touch: 'fridge-shelf' },
  { id: 'hand-wash', name: 'Washing hands before the tap warms up', short: 'Cold hand wash', shape: 'bath-tap', channel: 'touch', touch: 'hand-wash' },
  { id: 'front-door', name: 'Going out without gloves', short: 'Out with no gloves', shape: 'front-door', channel: 'touch', touch: 'front-door' },
]
export const wishTemps = (w: Wish, c: Climate, t0: number): number[] => { if (w.touch) { const t = LIBRARY.find(x => x.id === w.touch)!; return contactTemps(t, tempOf(t, c), t0) } return [w.temp!] }
const MARGIN = 1.8 // C above the line where a reaction becomes unlikely
/** The one rule for calling a day easy: low chance, or back within a few points of this person's usual. */
export const easyBelow = (base: number): number => Math.max(.2, base + .08)
/** Chance on a day that is far enough from any infusion for the drug's part to be gone. */
export const usual = (post: Posterior, temps: number[]): number => { let s = 0; post.ps.forEach((p, i) => { if (post.w[i] > 1e-6) { let q = 0; for (const t of temps) q += pReact(t, p.base); s += post.w[i] * q / temps.length } }); return s }
export interface WhenAnswer { day: number | null; early: number; late: number; p: number[]; held: boolean } // days count from 1 = infusion day; held: the team's rule is what sets the day
export function easyFrom(post: Posterior, temps: number[], cycle: number, length: number, teamDays = 0): WhenAnswer {
  const base = usual(post, temps), p = Array.from({ length }, (_, i) => chance(post, i + 1, cycle, temps)), ok = (x: number) => x < easyBelow(base)
  let model: number | null = null; for (let d = length; d >= 3; d--) { if (!ok(p[d - 1])) break; model = d } // after the day-three peak, and it must stay easy
  const mid = [...temps].sort((a, b) => a - b)[temps.length >> 1]
  const each = post.ps.map((q, i) => { if (post.w[i] < 1e-6) return length + 1; for (let d = 3; d <= length; d++) { const L = lineAt(q, d, cycle); if (L < mid - MARGIN || L - q.base < 1) return d } return length + 1 })
  const floor = teamDays + 1, day = model === null ? null : Math.max(model, floor)
  return { day: day !== null && day > length ? null : day, early: Math.max(floor, weightedQuantile(each, post.w, .1)), late: Math.max(floor, weightedQuantile(each, post.w, .9)), p, held: model !== null && floor > model }
}
