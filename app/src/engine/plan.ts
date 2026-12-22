// Fewest, easiest changes that lift every risky touch back over the line.
// A weighted set-cover problem, solved exactly by branch and bound: household lists are short enough.
import { type Touch } from './home.ts'
export interface Fix { id: string; kind: 'gloves' | 'sleeve' | 'warm' | 'swap'; name: string; how: string; effort: number; helps: Record<string, number> } // touch id -> remaining chance of a reaction
export interface PlanResult { chosen: Fix[]; residual: Record<string, number>; assigned: Record<string, string>; uncovered: string[]; effort: number; explored: number }

export type Evaluate = (t: Touch, cover: string) => number
export type EvaluateAt = (t: Touch, tObj: number) => number
export function candidateFixes(risky: Touch[], ev: Evaluate, evAt: EvaluateAt): Fix[] {
  const out: Fix[] = []
  const group = (id: string, name: string, how: string, cover: string, effort: number, test: (t: Touch) => boolean) => {
    const h: Record<string, number> = {}; for (const t of risky) if (test(t) && !t.noGlove) h[t.id] = ev(t, cover)
    if (Object.keys(h).length) out.push({ id, kind: 'gloves', name, how, effort, helps: h })
  }
  const kitchen = (t: Touch) => t.room === 'Kitchen' && t.mat !== 'water'
  const away = (t: Touch) => ['Front door', 'Car', 'Out and about'].includes(t.room)
  group('gloves-kitchen', 'Knit gloves on a hook by the fridge', 'Put them on before the door opens, not after.', 'knit', 2, kitchen)
  group('gloves-kitchen-thick', 'Padded oven mitt or insulated glove by the freezer', 'For anything that comes out of the freezer.', 'winter', 2.6, kitchen)
  group('gloves-out', 'Insulated gloves kept inside the front door', 'On while you are still in the warm. They also slow your hands cooling in the air.', 'winter', 1.5, away)
  for (const t of risky) {
    if (t.sleeve) out.push({ id: 'sleeve-' + t.id, kind: 'sleeve', name: `Foam sleeve on the ${t.name.toLowerCase()}`, how: 'Wrap {foam} of foam, cork or felt around the part you grip. Leave it there.', effort: 1.2, helps: { [t.id]: ev(t, 'sleeve') } })
    if (t.room === 'Kitchen' && ['fridge'].includes(t.source) && !t.sleeve && t.mat !== 'water') out.push({ id: 'towel-' + t.id, kind: 'sleeve', name: `Dry dish towel for the ${t.name.toLowerCase()}`, how: 'Four layers, kept dry. Wet cloth passes heat quickly.', effort: 1.4, helps: { [t.id]: ev(t, 'towel') } })
  }
  const wet = risky.filter(t => t.source === 'tap')
  if (wet.length) out.push({ id: 'warm-tap', kind: 'warm', name: 'Run the tap to lukewarm before hands go in', how: 'Test with your elbow or a thermometer, not your fingertips. Aim for {t:32} to {t:37}, never hot.', effort: 1, helps: Object.fromEntries(wet.map(t => [t.id, evAt(t, 34)])) })
  const steelInside = risky.filter(t => t.source === 'room' && !t.sleeve && ['steel', 'brass'].includes(t.mat) && t.room === 'Kitchen')
  if (steelInside.length) out.push({ id: 'swap-wood', kind: 'swap', name: 'Use wooden or plastic-handled cutlery', how: 'Same room, same temperature, less heat pulled from your fingers.', effort: 1.2, helps: Object.fromEntries(steelInside.map(t => [t.id, ev({ ...t, mat: 'wood', thickness: undefined }, 'none')])) })
  return out
}
export function solvePlan(risky: { id: string; p: number }[], fixes: Fix[], target = .2): PlanResult {
  const reach: Record<string, number> = {}
  for (const r of risky) reach[r.id] = Math.min(r.p, ...fixes.map(f => f.helps[r.id] ?? 1))
  // A touch counts as covered when its chance is under the target, or as low as any fix can take it if none gets there.
  const need = risky.filter(r => reach[r.id] < r.p - .05), goal: Record<string, number> = {}
  for (const r of need) goal[r.id] = Math.max(target, reach[r.id] + 1e-9)
  const opts = fixes.map(f => ({ f, set: need.filter(r => (f.helps[r.id] ?? 1) <= goal[r.id]).map(r => r.id) })).filter(o => o.set.length)
  let best: Fix[] = [], bestCost = Infinity, explored = 0
  const cheapest: Record<string, number> = {}
  for (const r of need) cheapest[r.id] = Math.min(...opts.filter(o => o.set.includes(r.id)).map(o => o.f.effort / o.set.length))
  const go = (open: Set<string>, picked: Fix[], cost: number) => {
    explored++
    if (!open.size) { if (cost < bestCost - 1e-9) { bestCost = cost; best = [...picked] } return }
    let lb = 0; for (const id of open) lb += cheapest[id]
    if (cost + lb >= bestCost - 1e-9) return
    let pick = '', few = Infinity
    for (const id of open) { const n = opts.filter(o => o.set.includes(id)).length; if (n < few) { few = n; pick = id } }
    for (const o of opts.filter(o => o.set.includes(pick)).sort((a, b) => a.f.effort / a.set.length - b.f.effort / b.set.length)) {
      const next = new Set(open); for (const id of o.set) next.delete(id); picked.push(o.f); go(next, picked, cost + o.f.effort); picked.pop()
    }
  }
  go(new Set(need.map(r => r.id)), [], 0)
  const residual: Record<string, number> = {}, assigned: Record<string, string> = {}
  for (const r of risky) { residual[r.id] = r.p; for (const f of best) if ((f.helps[r.id] ?? 1) < residual[r.id]) { residual[r.id] = f.helps[r.id]; assigned[r.id] = f.id } }
  return { chosen: best, residual, assigned, uncovered: risky.filter(r => residual[r.id] >= target).map(r => r.id), effort: best.reduce((s, f) => s + f.effort, 0), explored }
}
