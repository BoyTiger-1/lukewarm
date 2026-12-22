// A trip as a list of legs. The finger cools and rewarms along the way, and each thing touched starts from that finger.
import { simulateFinger, tempAt, type AirSegment, type FingerTrace } from './finger.ts'
import { COVERS, contactTemps, levelOf, type Level } from './home.ts'
import { chance, type Posterior } from './line.ts'
import params from '../data/params.json' with { type: 'json' }
export type Place = 'out' | 'car' | 'in'
export interface LegKind { id: string; name: string; place: Place; pace: number; touches: { name: string; mat: string; seconds: number; thickness?: number; backing?: string; temp?: number }[]; minutes: number }
export const LEGS: LegKind[] = [
  { id: 'walk', name: 'Walk', place: 'out', pace: 1.3, minutes: 8, touches: [] },
  { id: 'wait', name: 'Wait for a bus', place: 'out', pace: 0, minutes: 10, touches: [] },
  { id: 'scrape', name: 'Scrape the windshield', place: 'out', pace: .4, minutes: 4, touches: [{ name: 'Ice scraper', mat: 'nylon', seconds: 90 }] },
  { id: 'shovel', name: 'Clear snow', place: 'out', pace: .5, minutes: 10, touches: [{ name: 'Shovel shaft', mat: 'aluminium', seconds: 120, thickness: .0015 }] },
  { id: 'drive', name: 'Drive', place: 'car', pace: 0, minutes: 15, touches: [{ name: 'Belt buckle', mat: 'steel', seconds: 3, thickness: .0015 }, { name: 'Steering wheel', mat: 'leather', seconds: 60, thickness: .004 }] },
  { id: 'fuel', name: 'Fill up with gas', place: 'out', pace: .2, minutes: 4, touches: [{ name: 'Pump handle', mat: 'nylon', seconds: 90 }] },
  { id: 'shop', name: 'Shop indoors', place: 'in', pace: 0, minutes: 25, touches: [{ name: 'Store fridge item', mat: 'softplastic', seconds: 5, thickness: .0008, backing: 'water', temp: 3 }] },
  { id: 'inside', name: 'Be somewhere warm', place: 'in', pace: 0, minutes: 45, touches: [] },
  { id: 'door', name: 'Unlock the door', place: 'out', pace: 0, minutes: 1, touches: [{ name: 'Key', mat: 'brass', seconds: 6, thickness: .002 }, { name: 'Door handle', mat: 'brass', seconds: 3, thickness: .003 }] },
]
export interface Leg { kind: string; minutes: number; glove: string }
export interface Hour { time: string; temp: number; wind: number } // C, m/s at 10 m
export interface OutingTouch { leg: number; name: string; at: number; finger: number; contact: number; p: number; level: Level }
export interface OutingResult { trace: FingerTrace; legs: { start: number; end: number; air: number; low: number; p: number; level: Level }[]; touches: OutingTouch[]; worst: number; coldest: number; under: number } // under: minutes the finger itself spends below the line
export function runOuting(legs: Leg[], startHour: number, hours: Hour[], t0: number, post: Posterior, day: number, cycle: number, room = 20, line = -Infinity): OutingResult {
  const segs: AirSegment[] = [], marks: { start: number; end: number; air: number }[] = []
  let clock = 0, cabin: number | null = null
  for (const l of legs) {
    const k = LEGS.find(x => x.id === l.kind)!, h = hours[Math.min(hours.length - 1, startHour + Math.floor(clock / 60))]
    const start = clock, glove = COVERS[l.glove].air
    if (k.place === 'car') { // cabin starts at outdoor temperature and the heater closes about 1/8 of the gap each minute
      cabin ??= h.temp
      for (let m = 0; m < l.minutes; m++) { segs.push({ minutes: 1, air: cabin, wind: .3, glove }); cabin += (21 - cabin) * .125 }
    } else if (k.place === 'in') { segs.push({ minutes: l.minutes, air: room, wind: .15, glove }); cabin = null }
    else { segs.push({ minutes: l.minutes, air: h.temp, wind: Math.max(.3, h.wind * .5 + k.pace), glove }); cabin = null } // wind at hand height is roughly half the 10 m value in built-up streets
    clock += l.minutes; marks.push({ start, end: clock, air: h.temp })
  }
  const trace = simulateFinger(segs, t0, params.finger)
  const touches: OutingTouch[] = []
  const outLegs = legs.map((l, i) => {
    const k = LEGS.find(x => x.id === l.kind)!, m = marks[i]
    for (const t of k.touches) {
      const at = Math.min(m.end, m.start + .5), finger = tempAt(trace, at)
      const obj = t.temp ?? m.air
      const v = contactTemps(t, obj, Math.max(6, finger), l.glove), p = chance(post, day, cycle, v)
      touches.push({ leg: i, name: t.name, at, finger, contact: [...v].sort((a, b) => a - b)[6], p, level: levelOf(p) })
    }
    let low = Infinity; trace.min.forEach((x, j) => { if (x >= m.start && x <= m.end) low = Math.min(low, trace.temp[j]) })
    const sd = 2.4, p = chance(post, day, cycle, [low - sd, low, low + sd])
    return { ...m, low, p, level: levelOf(p) }
  })
  return { trace, legs: outLegs, touches, worst: Math.max(0, ...outLegs.map(l => l.p), ...touches.map(t => t.p)), coldest: Math.min(...trace.temp), under: trace.min.reduce((s, m, i) => i && trace.temp[i] < line ? s + m - trace.min[i - 1] : s, 0) }
}
