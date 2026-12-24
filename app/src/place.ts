// Which thing stands in which room, and what each address opens.
import type { Assessed, Touch } from './engine/home.ts'
import type { Derived, State } from './store.ts'
import type { Zone } from './world/rooms.ts'
import type { View } from './world/scene.ts'
export const WALK: Zone[] = ['out', 'hall', 'living', 'kitchen', 'bath']
export const NAME: Record<Zone, string> = { out: 'Outside', hall: 'Hall', living: 'Living room', kitchen: 'Kitchen', bath: 'Bathroom' }
export const THE: Record<Zone, string> = { out: 'outside', hall: 'in the hall', living: 'in the living room', kitchen: 'in the kitchen', bath: 'in the bathroom' }
const ZONE: Record<string, Zone> = { Kitchen: 'kitchen', Bathroom: 'bath', 'Around the house': 'living', 'Front door': 'hall', Car: 'out', 'Out and about': 'out' }
export const zoneOf = (t: Pick<Touch, 'id' | 'room'>): Zone => t.id === 'mailbox' || t.id === 'rail' ? 'out' : ZONE[t.room]
const SLOTS: Record<Zone, number> = { out: 2, hall: 0, living: 2, kitchen: 3, bath: 2 }
/** Things people add themselves sit on a table as little parcels; when the table is full they stay in the list. */
export function anchorOf(s: Pick<State, 'touches'>, t: Touch): string | null { if (!t.id.startsWith('own-')) return t.id; const z = zoneOf(t), i = s.touches.filter(x => x.id.startsWith('own-') && zoneOf(x) === z).findIndex(x => x.id === t.id); return i >= 0 && i < SLOTS[z] ? `own${i + 1}-${z}` : null }
/** A touch as it stands now: with its change in place if that one is ticked off. */
export const standing = (s: State, d: Derived, a: Assessed): Assessed => s.done.includes(d.plan.assigned[a.touch.id]) ? d.after[a.touch.id] : a
export const frostOf = (a: Assessed, line: number): number => a.level === 'fine' && a.contact >= line ? 0 : a.contact < line ? Math.min(1, .42 + (line - a.contact) / 11) : .2
export interface Route { view: View; focus: string | null; sheet: string; arg?: string }
const SPOT: Record<string, [Zone, string | null]> = { when: ['kitchen', 'calendar'], drinks: ['kitchen', 'kettle'], blanket: ['living', 'blanket'], ready: ['hall', 'basket'], tags: ['hall', 'notices'], trip: ['out', null], notebook: ['living', 'notebook'], team: ['living', 'notebook'], evidence: ['living', 'notebook'], settings: ['living', 'notebook'], things: ['living', null], help: ['living', null], card: ['hall', 'notices'], start: ['porch' as Zone, null], today: ['living', null] }
export function route(h: string[], s: State): Route {
  const [a = '', b] = h; if ((WALK as string[]).includes(a)) return { view: a as View, focus: null, sheet: '' }
  if (a === 'thing') { const t = s.touches.find(x => x.id === b); return { view: t ? zoneOf(t) : 'living', focus: t ? anchorOf(s, t) : null, sheet: 'thing', arg: b } }
  if (a === 'checkin') return { view: (WALK as string[]).includes(b ?? '') ? b as View : 'kitchen', focus: null, sheet: 'checkin' }
  if (a in SPOT) return { view: SPOT[a][0], focus: SPOT[a][1], sheet: a === 'today' ? '' : a, arg: b }
  return { view: 'porch', focus: null, sheet: a ? 'lost' : 'porch' }
}
