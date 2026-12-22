// The things a person touches, where their temperature comes from, and what can be put between hand and thing.
import { simulateTouch, type Cover, type TouchParams, type TouchResult } from './touch.ts'
import { chance, type Posterior } from './line.ts'
import { normals } from './stats.ts'
import params from '../data/params.json' with { type: 'json' }

export type Room = 'Kitchen' | 'Bathroom' | 'Around the house' | 'Front door' | 'Car' | 'Out and about'
export const ROOMS: Room[] = ['Kitchen', 'Bathroom', 'Around the house', 'Front door', 'Car', 'Out and about']
export type Source = 'room' | 'fridge' | 'freezer' | 'tap' | 'outside' | 'garage' | 'shopfridge' | 'fixed'
export interface Touch {
  id: string; name: string; room: Room; mat: string; source: Source; seconds: number
  temp?: number        // only when source is 'fixed', C
  thickness?: number   // m
  backing?: string
  sleeve?: boolean     // a stick-on or slip-on sleeve makes sense here
  noGlove?: boolean    // needs bare fingers
  perDay: number
}
export interface Climate { room: number; fridge: number; freezer: number; tap: number; outside: number }
export const DEFAULT_CLIMATE: Climate = { room: 20, fridge: 4, freezer: -18, tap: 8, outside: -6 }
export const SOURCE_LABEL: Record<Source, string> = { room: 'Room temperature', fridge: 'Fridge', freezer: 'Freezer', tap: 'Cold tap water', outside: 'Outdoors', garage: 'Garage or porch', shopfridge: 'Store fridge', fixed: 'I measured it' }
export function tempOf(t: Touch, c: Climate): number {
  switch (t.source) {
    case 'room': return c.room; case 'fridge': return c.fridge; case 'freezer': return c.freezer; case 'tap': return c.tap
    case 'outside': return c.outside; case 'garage': return (c.outside + c.room) / 2 - 3; case 'shopfridge': return 3; case 'fixed': return t.temp ?? c.room
  }
}
// thickness values are typical wall thicknesses, in metres
export const LIBRARY: Touch[] = [
  { id: 'fridge-handle', name: 'Fridge door handle', room: 'Kitchen', mat: 'steel', source: 'room', seconds: 3, thickness: .0015, sleeve: true, perDay: 12 },
  { id: 'fridge-shelf', name: 'Wire fridge shelf', room: 'Kitchen', mat: 'steel', source: 'fridge', seconds: 2, thickness: .004, perDay: 3 },
  { id: 'milk', name: 'Milk bottle', room: 'Kitchen', mat: 'softplastic', source: 'fridge', seconds: 8, thickness: .0008, backing: 'water', sleeve: true, perDay: 3 },
  { id: 'juice-carton', name: 'Juice carton', room: 'Kitchen', mat: 'cardboard', source: 'fridge', seconds: 8, thickness: .0006, backing: 'water', sleeve: true, perDay: 2 },
  { id: 'can', name: 'Soda can', room: 'Kitchen', mat: 'aluminium', source: 'fridge', seconds: 15, thickness: .00012, backing: 'water', sleeve: true, perDay: 1 },
  { id: 'jar', name: 'Glass jar', room: 'Kitchen', mat: 'glass', source: 'fridge', seconds: 8, thickness: .003, backing: 'water', perDay: 2 },
  { id: 'veg', name: 'Rinsing vegetables, cold water', room: 'Kitchen', mat: 'water', source: 'tap', seconds: 30, noGlove: false, perDay: 1 },
  { id: 'freezer-drawer', name: 'Freezer drawer front', room: 'Kitchen', mat: 'nylon', source: 'freezer', seconds: 3, thickness: .003, sleeve: true, perDay: 2 },
  { id: 'frozen-peas', name: 'Bag of frozen food', room: 'Kitchen', mat: 'ice', source: 'freezer', seconds: 6, perDay: 1 },
  { id: 'counter', name: 'Stone countertop', room: 'Kitchen', mat: 'stone', source: 'room', seconds: 20, perDay: 6 },
  { id: 'cutlery', name: 'Steel cutlery', room: 'Kitchen', mat: 'steel', source: 'room', seconds: 20, thickness: .003, perDay: 6 },
  { id: 'wooden-spoon', name: 'Wooden spoon', room: 'Kitchen', mat: 'wood', source: 'room', seconds: 30, perDay: 2 },
  { id: 'hand-wash', name: 'Washing hands, first cold water', room: 'Bathroom', mat: 'water', source: 'tap', seconds: 6, perDay: 8, noGlove: true },
  { id: 'bath-tap', name: 'Metal faucet', room: 'Bathroom', mat: 'brass', source: 'room', seconds: 2, thickness: .003, sleeve: true, perDay: 8 },
  { id: 'tiles', name: 'Tiled wall or sink', room: 'Bathroom', mat: 'ceramic', source: 'room', seconds: 5, perDay: 4 },
  { id: 'toothbrush', name: 'Toothbrush under cold water', room: 'Bathroom', mat: 'nylon', source: 'tap', seconds: 20, perDay: 2 },
  { id: 'banister', name: 'Wooden banister', room: 'Around the house', mat: 'wood', source: 'room', seconds: 8, perDay: 6 },
  { id: 'window', name: 'Window latch', room: 'Around the house', mat: 'brass', source: 'garage', seconds: 3, thickness: .004, sleeve: true, perDay: 1 },
  { id: 'laundry', name: 'Wet laundry', room: 'Around the house', mat: 'water', source: 'tap', seconds: 20, perDay: .5 },
  { id: 'front-door', name: 'Outside door handle', room: 'Front door', mat: 'brass', source: 'outside', seconds: 3, thickness: .003, sleeve: true, perDay: 3 },
  { id: 'keys', name: 'Keys from a coat pocket', room: 'Front door', mat: 'brass', source: 'garage', seconds: 6, thickness: .002, perDay: 3 },
  { id: 'mailbox', name: 'Metal mailbox', room: 'Front door', mat: 'iron', source: 'outside', seconds: 4, thickness: .001, perDay: 1 },
  { id: 'rail', name: 'Iron step railing', room: 'Front door', mat: 'iron', source: 'outside', seconds: 8, thickness: .003, sleeve: true, perDay: 3 },
  { id: 'dog-lead', name: 'Dog leash clip', room: 'Front door', mat: 'brass', source: 'garage', seconds: 4, thickness: .004, perDay: 2 },
  { id: 'wheel', name: 'Steering wheel', room: 'Car', mat: 'leather', source: 'outside', seconds: 60, thickness: .004, sleeve: true, perDay: 2 },
  { id: 'car-door', name: 'Car door handle', room: 'Car', mat: 'nylon', source: 'outside', seconds: 2, thickness: .003, perDay: 3 },
  { id: 'belt', name: 'Seat belt buckle', room: 'Car', mat: 'steel', source: 'outside', seconds: 3, thickness: .0015, perDay: 2 },
  { id: 'fuel', name: 'Fuel pump handle', room: 'Car', mat: 'nylon', source: 'outside', seconds: 90, perDay: .2 },
  { id: 'trolley', name: 'Shopping cart left outside', room: 'Out and about', mat: 'nylon', source: 'outside', seconds: 60, thickness: .003, perDay: .3 },
  { id: 'chiller', name: 'Bottle from a store fridge', room: 'Out and about', mat: 'softplastic', source: 'shopfridge', seconds: 5, thickness: .0008, backing: 'water', perDay: 1 },
  { id: 'bus-pole', name: 'Bus or train pole', room: 'Out and about', mat: 'steel', source: 'room', seconds: 60, thickness: .002, perDay: .5 },
]

export interface CoverKind { id: string; name: string; cover: Cover; air: number; hint: string }
// Contact resistance = compressed thickness / conductivity. Insulated gloves sit in EN 511 contact-cold level 1-2.
export const COVERS: Record<string, CoverKind> = {
  none: { id: 'none', name: 'Bare hand', cover: { r: 0, c: 0 }, air: 0, hint: '' },
  rubber: { id: 'rubber', name: 'Thin rubber glove', cover: { r: .0025, c: 850 }, air: .01, hint: '0.5 mm of rubber keeps water off but barely slows heat.' },
  knit: { id: 'knit', name: 'Knit glove', cover: { r: .02, c: 250 }, air: .06, hint: 'About 1 mm of squashed wool or fleece.' },
  winter: { id: 'winter', name: 'Insulated glove', cover: { r: .06, c: 800 }, air: .18, hint: 'The padded kind sold for winter work or skiing.' },
  sleeve: { id: 'sleeve', name: 'Foam or cork sleeve', cover: { r: .05, c: 300 }, air: 0, hint: 'A thin wrap of foam, cork or folded felt.' },
  towel: { id: 'towel', name: 'Folded dish towel', cover: { r: .035, c: 700 }, air: 0, hint: 'Four dry layers.' },
}

const DRAWS = normals(12, 3)
export const PEOPLE: TouchParams[] = DRAWS.map(z => ({ ...params.touch, t0: params.spread.t0 * z[0] * 0.5, hc: params.touch.hc * Math.exp(z[1] * params.spread.hc), ks: params.touch.ks * Math.exp(z[2] * params.spread.ks) }))
const memo = new Map<string, number[]>()
/** Coldest contact temperature during the touch, for 12 plausible hands. t0 is this person's fingertip temperature. */
export function contactTemps(t: Pick<Touch, 'mat' | 'seconds' | 'thickness' | 'backing'>, tObj: number, t0: number, cover = 'none'): number[] {
  const key = [t.mat, t.seconds, t.thickness, t.backing, tObj.toFixed(1), t0.toFixed(1), cover].join('|')
  let v = memo.get(key)
  if (!v) {
    const c = COVERS[cover].cover
    v = PEOPLE.map(p => simulateTouch({ mat: t.mat, tObj, seconds: t.seconds, thickness: t.thickness, backing: t.backing, cover: c.r ? c : null }, { ...p, t0: Math.min(35, t0 + p.t0) }).min)
    if (memo.size > 6000) memo.clear(); memo.set(key, v)
  }
  return v
}
export function typicalCurve(t: Pick<Touch, 'mat' | 'seconds' | 'thickness' | 'backing'>, tObj: number, t0: number, cover = 'none', seconds = t.seconds): TouchResult {
  const c = COVERS[cover].cover
  return simulateTouch({ mat: t.mat, tObj, seconds, thickness: t.thickness, backing: t.backing, cover: c.r ? c : null }, { ...params.touch, t0 })
}
export const median = (a: number[]): number => { const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2 }
export type Level = 'fine' | 'maybe' | 'bites'
export const levelOf = (p: number): Level => p < .2 ? 'fine' : p < .5 ? 'maybe' : 'bites'
export interface Assessed { touch: Touch; tObj: number; contact: number; lo: number; hi: number; p: number; level: Level }
export function assess(t: Touch, c: Climate, t0: number, post: Posterior, day: number, cycle: number, cover = 'none'): Assessed {
  const tObj = tempOf(t, c), v = contactTemps(t, tObj, t0, cover), s = [...v].sort((a, b) => a - b), p = chance(post, day, cycle, v)
  return { touch: t, tObj, contact: median(v), lo: s[1], hi: s[s.length - 2], p, level: levelOf(p) }
}
