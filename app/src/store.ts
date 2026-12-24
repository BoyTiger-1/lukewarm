import { useEffect, useState } from 'preact/hooks'
import { COVERS, DEFAULT_CLIMATE, LIBRARY, ROOMS, SOURCE_LABEL, tempOf, assess, contactTemps, type Assessed, type Climate, type Touch } from './engine/home.ts'
import { bandAt, chance, lineAt, posterior, pReact, type Channel, type LineBand, type LineLog, type Posterior } from './engine/line.ts'
import { candidateFixes, solvePlan, type PlanResult, type Fix } from './engine/plan.ts'
import { rng } from './engine/stats.ts'
import { LEGS, type Hour, type Leg } from './engine/outing.ts'
import { MATERIALS } from './engine/materials.ts'
import wx from './data/sample-weather.json' with { type: 'json' }

export interface Log { id: string; date: string; channel: Channel; name: string; temp: number; felt: 0 | 1 | 2; note?: string }
export interface Forecast { fetched: string; start: string; temp: number[]; wind: number[]; sample?: boolean } // start: local date of hour 0
export interface State {
  v: 1; ready: boolean; sample: boolean; unit: 'C' | 'F'; everyDays: number; totalCycles: number; firstDate: string; skips: Record<number, number>
  hands: 'cold' | 'average' | 'warm'; place: { name: string; lat: number; lon: number } | null; climate: Climate; touches: Touch[]; excluded: string[]; done: string[]; logs: Log[]; legs: Leg[]; forecast: Forecast | null; theme: 'day' | 'evening'
  questions: string[] // to ask the care team
  bag: string[] // ticked for the next infusion day
  teamDays: number // days after each infusion the care team said to avoid cold; 0 = not told
}
const KEY = 'lukewarm-v1'
export const iso = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const parse = (s: string): Date => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12) }
export const addDays = (s: string, n: number): string => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d) }
export const daysBetween = (a: string, b: string): number => Math.round((parse(b).getTime() - parse(a).getTime()) / 864e5)
export const today = (): string => iso(new Date())
const COMMON = LIBRARY.filter(t => !['veg', 'jar', 'laundry', 'fuel', 'trolley', 'bus-pole', 'dog-lead', 'window', 'mailbox', 'tiles', 'wheel', 'counter'].includes(t.id))
export const DEFAULT_LEGS: Leg[] = [{ kind: 'scrape', minutes: 4, glove: 'none' }, { kind: 'drive', minutes: 12, glove: 'none' }, { kind: 'shop', minutes: 25, glove: 'none' }, { kind: 'drive', minutes: 12, glove: 'none' }, { kind: 'door', minutes: 1, glove: 'none' }]
export const blank = (): State => ({ v: 1, ready: false, sample: false, unit: /^en-(US|LR|KY|BS|BZ|PW)/.test(navigator.language) ? 'F' : 'C', everyDays: 14, totalCycles: 8, firstDate: today(), skips: {}, hands: 'average', place: null, climate: { ...DEFAULT_CLIMATE }, touches: structuredClone(COMMON), excluded: [], done: [], logs: [], legs: structuredClone(DEFAULT_LEGS), forecast: null, theme: 'evening', questions: [], bag: [], teamDays: 0 })

const sampleForecast = (): Forecast => ({ fetched: new Date().toISOString(), start: today(), temp: wx.temp, wind: wx.wind, sample: true })
/** A made-up person, so the whole tool can be tried at once: cycle 4, day 3, sixteen entries behind them. */
export function sampleState(unit?: 'C' | 'F'): State {
  const s = blank(); if (unit) s.unit = unit
  s.ready = true; s.sample = true; s.firstDate = addDays(today(), -44); s.hands = 'average'
  s.place = { name: 'Minneapolis, January (sample)', lat: 45, lon: -93.3 }
  s.touches = structuredClone(LIBRARY.filter(t => !['fuel', 'bus-pole', 'trolley'].includes(t.id)))
  s.forecast = sampleForecast()
  s.climate.outside = Math.round(dayMean(s.forecast, today()) ?? -5)
  const r = rng(11), truth = { base: 13.5, amp: 9.5, tau: 3.6 }
  const plan: [number, string][] = [[-39, 'fridge-shelf'], [-38, 'keys'], [-35, 'can'], [-28, 'front-door'], [-28, 'milk'], [-27, 'hand-wash'], [-26, 'bath-tap'], [-25, 'can'], [-22, 'jar'], [-19, 'fridge-shelf'], [-15, 'can'], [-14, 'cutlery'], [-13, 'milk'], [-12, 'front-door'], [-10, 'jar'], [-8, 'fridge-shelf'], [-5, 'milk'], [-1, 'hand-wash'], [-1, 'counter']]
  s.logs = plan.map(([off, id], i) => { const date = addDays(today(), off), t = LIBRARY.find(x => x.id === id)!, dc = dayCycle(s, date), temp = middle(contactTemps(t, id === 'front-door' || id === 'keys' ? (id === 'keys' ? 6 : -3) : ({ fridge: 4, tap: 8 } as Record<string, number>)[t.source] ?? 20, 30))
    const p = pReact(temp, lineAt(truth, dc.day, dc.cycle)), hit = r() < p; return { id: 's' + i, date, channel: 'touch' as Channel, name: t.name, temp: +temp.toFixed(1), felt: (hit ? (p > .85 ? 2 : 1) : 0) as 0 | 1 | 2 } })
  s.logs.push({ id: 'd1', date: addDays(today(), -13), channel: 'sip', name: 'Water from the fridge', temp: 8, felt: 2 }, { id: 'd2', date: addDays(today(), -6), channel: 'sip', name: 'Orange juice', temp: 12, felt: 0 }, { id: 'd3', date: addDays(today(), -1), channel: 'sip', name: 'Tap water', temp: 14, felt: 1 })
  return s
}
const middle = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1]

let state: State = (() => { try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return s?.v === 1 ? { ...blank(), ...s } : blank() } catch { return blank() } })()
const subs = new Set<() => void>()
export const get = (): State => state
export function set(p: Partial<State>) { state = { ...state, ...p }; cacheKey = ''; try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* private mode: keep going in memory */ } subs.forEach(f => f()) }
let undo: { label: string; was: State; at: number } | null = null
/** A change that can be taken back from the note at the bottom of the screen. */
export function act(label: string, p: Partial<State>) { undo = { label, was: state, at: Date.now() }; set(p) }
export const lastUndo = () => undo
export function takeBack() { if (undo) { const w = undo.was; undo = null; set(w) } }
export function clearUndo() { undo = null; subs.forEach(f => f()) }
export function erase() { try { localStorage.removeItem(KEY) } catch { /* nothing stored */ } state = blank(); undo = null; cacheKey = ''; subs.forEach(f => f()) }
export function useStore(): State { const [, n] = useState(0); useEffect(() => { const f = () => n(x => x + 1); subs.add(f); return () => { subs.delete(f) } }, []); return state }
const isDate = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) && iso(parse(x)) === x
const strings = (x: unknown): string[] => Array.isArray(x) ? x.filter(q => typeof q === 'string' && q.length <= 300).slice(0, 40) : []
const num = (x: unknown, lo: number, hi: number): x is number => typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi
/** Restore a saved copy. Every field is checked, because a half-valid file would break the plan later. */
export function importState(text: string): State {
  const bad = () => { throw new Error('This file was not saved by Lukewarm.') }, s = JSON.parse(text), b = blank()
  if (s?.v !== 1 || !Array.isArray(s.touches) || !Array.isArray(s.logs) || !isDate(s.firstDate)) bad()
  const mats = new Set(MATERIALS.map(m => m.id))
  if (!s.touches.every((t: any) => t && typeof t.id === 'string' && typeof t.name === 'string' && ROOMS.includes(t.room) && mats.has(t.mat) && t.source in SOURCE_LABEL && num(t.seconds, 1, 300) && num(t.perDay, 0, 100) && (t.thickness === undefined || num(t.thickness, 1e-5, 1)))) bad()
  if (!s.logs.every((l: any) => l && typeof l.id === 'string' && isDate(l.date) && (l.channel === 'touch' || l.channel === 'sip') && typeof l.name === 'string' && num(l.temp, -40, 60) && [0, 1, 2].includes(l.felt))) bad()
  if (!Object.keys(b.climate).every(k => num(s.climate?.[k], -60, 60)) || !num(s.everyDays, 7, 42) || !num(s.totalCycles, 1, 24)) bad()
  const legs = Array.isArray(s.legs) && s.legs.every((l: any) => LEGS.some(k => k.id === l?.kind) && num(l.minutes, 1, 240) && l.glove in COVERS) ? s.legs : b.legs
  return { ...b, ...s, legs, hands: s.hands in T0 ? s.hands : 'average', unit: s.unit === 'C' ? 'C' : 'F', theme: s.theme === 'evening' ? 'evening' : 'day', teamDays: num(s.teamDays, 0, 28) ? s.teamDays : 0, questions: strings(s.questions), bag: strings(s.bag), skips: typeof s.skips === 'object' && s.skips ? s.skips : {}, excluded: Array.isArray(s.excluded) ? s.excluded : [], done: Array.isArray(s.done) ? s.done : [], place: s.place && typeof s.place.name === 'string' && num(s.place.lat, -90, 90) && num(s.place.lon, -180, 180) ? s.place : null, forecast: s.sample === true ? sampleForecast() : null, sample: s.sample === true, ready: true }
}

// ---- treatment calendar ----
export function infusions(s: State): string[] { const out: string[] = []; let d = s.firstDate; for (let i = 0; i < s.totalCycles; i++) { d = i === 0 ? s.firstDate : addDays(d, s.everyDays + (s.skips[i + 1] ?? 0)); out.push(d) } return out }
export interface DC { day: number; cycle: number }
export function dayCycle(s: State, date: string): DC { const inf = infusions(s); let c = 0; for (let i = 0; i < inf.length; i++) if (inf[i] <= date) c = i + 1; return c ? { cycle: c, day: daysBetween(inf[c - 1], date) + 1 } : { cycle: 0, day: 0 } }

// ---- derived values, cached until something changes ----
export const T0 = { cold: 26, average: 30, warm: 33 }
export interface Derived { dc: DC; touch: Posterior; sip: Posterior; band: LineBand; sipBand: LineBand; list: Assessed[]; risky: Assessed[]; fixes: Fix[]; plan: PlanResult; after: Record<string, Assessed> }
let cacheKey = '', cached: Derived | null = null
export function toLineLogs(s: State, ch: Channel): LineLog[] { return s.logs.filter(l => l.channel === ch).map(l => ({ ...dayCycle(s, l.date), temp: l.temp, reacted: l.felt > 0 })).filter(l => l.cycle > 0) }
export const tempsFor = (s: State, t: Touch): number[] => contactTemps(t, tempOf(t, s.climate), T0[s.hands])
/** The same touch with one change in place. */
export function withFix(s: State, t: Touch, fix: string, post: Posterior, day: number, cycle: number): Assessed {
  const t0 = T0[s.hands], cover = fix === 'gloves-kitchen' ? 'knit' : fix.startsWith('gloves') ? 'winter' : fix.startsWith('sleeve') ? 'sleeve' : fix.startsWith('towel') ? 'towel' : 'none'
  return assess(fix === 'warm-tap' ? { ...t, source: 'fixed', temp: 34 } : fix === 'swap-wood' ? { ...t, mat: 'wood', thickness: undefined } : t, s.climate, t0, post, day, cycle, cover)
}
export function derive(s: State): Derived { if (!cached || cacheKey !== today()) { cached = deriveFresh(s); cacheKey = today() } return cached }
export function deriveFresh(s: State): Derived {
  const dc = dayCycle(s, today()), touch = posterior('touch', toLineLogs(s, 'touch')), sip = posterior('sip', toLineLogs(s, 'sip')), t0 = T0[s.hands]
  // Before the first infusion there is nothing to feel yet, so plan for the day it usually bites most: day three of cycle one.
  const cy = Math.max(1, dc.cycle), day = dc.cycle ? dc.day : 3
  const list = s.touches.map(t => assess(t, s.climate, t0, touch, day, cy)), risky = list.filter(a => a.level !== 'fine')
  const fixes = candidateFixes(risky.map(a => a.touch), (t, cv) => assess(t, s.climate, t0, touch, day, cy, cv).p, (t, obj) => chance(touch, day, cy, contactTemps(t, obj, t0))).filter(f => !s.excluded.includes(f.id))
  const plan = solvePlan(risky.map(a => ({ id: a.touch.id, p: a.p })), fixes)
  const after: Record<string, Assessed> = {}
  for (const a of list) { const f = plan.chosen.find(x => x.id === plan.assigned[a.touch.id]); if (!f) { after[a.touch.id] = a; continue }
    after[a.touch.id] = withFix(s, a.touch, f.id, touch, day, cy) }
  return { dc, touch, sip, band: bandAt(touch, day, cy), sipBand: bandAt(sip, day, cy), list, risky, fixes, plan, after }
}
export const bandOn = (s: State, date: string, ch: Channel = 'touch'): LineBand | null => { const dc = dayCycle(s, date); return dc.cycle ? bandAt(derive(s)[ch], dc.day, dc.cycle) : null }

// ---- weather ----
export function dayHours(f: Forecast, date: string): Hour[] { const o = daysBetween(f.start, date) * 24; if (o < 0) return []; return f.temp.slice(o, o + 24).map((t, i) => ({ time: `${String(i).padStart(2, '0')}:00`, temp: t, wind: f.wind[o + i] })) }
export function dayMean(f: Forecast, date: string): number | null { const h = dayHours(f, date).slice(8, 20); return h.length ? h.reduce((a, b) => a + b.temp, 0) / h.length : null }
export async function findPlace(q: string): Promise<{ name: string; lat: number; lon: number }[]> {
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=5&name=${encodeURIComponent(q)}`); if (!r.ok) throw new Error('Place search is not answering.')
  const d = await r.json(); return (d.results ?? []).map((x: any) => ({ name: [x.name, x.admin1, x.country_code].filter(Boolean).join(', '), lat: Math.round(x.latitude * 10) / 10, lon: Math.round(x.longitude * 10) / 10 }))
}
export async function fetchForecast(p: { lat: number; lon: number }): Promise<Forecast> {
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&hourly=temperature_2m,wind_speed_10m&wind_speed_unit=ms&timezone=auto&forecast_days=10`); if (!r.ok) throw new Error('The forecast is not answering.')
  const h = (await r.json()).hourly; return { fetched: new Date().toISOString(), start: h.time[0].slice(0, 10), temp: h.temperature_2m, wind: h.wind_speed_10m }
}
export async function refreshWeather(): Promise<void> { const s = state; if (!s.place || s.sample) return; const f = await fetchForecast(s.place); const m = dayMean(f, today()); set({ forecast: f, climate: { ...state.climate, outside: m === null ? state.climate.outside : Math.round(m) } }) }
