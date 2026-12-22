import { test } from 'node:test'
import assert from 'node:assert/strict'
import { simulateTouch } from '../src/engine/touch.ts'
import { airH, simulateFinger } from '../src/engine/finger.ts'
import { bandAt, chance, posterior, type LineLog } from '../src/engine/line.ts'
import { COVERS, LIBRARY, contactTemps, median, levelOf } from '../src/engine/home.ts'
import { solvePlan, type Fix } from '../src/engine/plan.ts'
import { VESSELS, drinkAt, hotWaterMl, minutesTo } from '../src/engine/sip.ts'
import { DEFAULT_LEGS, sampleState, deriveFresh } from '../src/store.ts'
import { runOuting } from '../src/engine/outing.ts'
import { MATERIALS } from '../src/engine/materials.ts'
import { rng } from '../src/engine/stats.ts'
import params from '../src/data/params.json' with { type: 'json' }
const P = { ...params.touch, t0: 30 }
const lib = (id: string) => LIBRARY.find(t => t.id === id)!
const at = (mat: string, tObj: number, s: number, cover: any = null) => simulateTouch({ mat, tObj, seconds: s, cover }, P).min

test('metal pulls a fingertip lower than plastic, plastic lower than wood', () => {
  assert.ok(at('aluminium', 4, 10) < at('nylon', 4, 10)); assert.ok(at('nylon', 4, 10) < at('wood', 4, 10))
})
test('a fingertip never ends up colder than the thing or warmer than it began', () => {
  for (const m of MATERIALS) for (const T of [-18, 4, 20]) { const v = at(m.id, T, 30); assert.ok(v >= T - .01 && v <= 30.01, `${m.id} ${T} ${v}`) }
})
test('longer holds cool further, and a cover always helps', () => {
  assert.ok(at('steel', 4, 20) < at('steel', 4, 2))
  for (const c of Object.values(COVERS).filter(c => c.cover.r)) assert.ok(at('steel', 4, 10, c.cover) > at('steel', 4, 10), c.id)
})
test('a thing at skin temperature does not cool the finger', () => assert.ok(Math.abs(at('steel', 30, 10) - 30) < 1.5))
test('solver matches the exact two-body answer: T = (e1 T1 + e2 T2) / (e1 + e2), perfect contact, first moments', () => {
  const skin = Math.sqrt(.24 * 4.0e6)
  for (const id of ['aluminium', 'steel', 'glass', 'nylon', 'wood']) { const m = MATERIALS.find(x => x.id === id)!, e = Math.sqrt(m.k * m.rc), exact = skin * 30 / (skin + e)
    const got = simulateTouch({ mat: id, tObj: 0, seconds: 1 }, { t0: 30, hc: 1e7, ks: 1, w: 1, perf: 0 }).at(.3); assert.ok(Math.abs(got - exact) < 1, `${id}: ${got.toFixed(2)} against ${exact.toFixed(2)}`) }
})
test('wind and glove move the finger the right way; still air at body heat holds steady', () => {
  assert.ok(airH(5) > airH(.3))
  const end = (wind: number, glove: number) => simulateFinger([{ minutes: 20, air: -5, wind, glove }], 30, params.finger).temp.at(-1)!
  assert.ok(end(5, 0) < end(.5, 0)); assert.ok(end(1, .18) > end(1, 0) + 5)
})
test('the line peaks on day 3, sinks after, and the first cycle is milder', () => {
  const p = posterior('touch', []), m = (d: number, c: number) => bandAt(p, d, c).mid
  assert.ok(m(3, 3) > m(1, 3) && m(3, 3) > m(6, 3) && m(6, 3) > m(12, 3)); assert.ok(m(3, 1) < m(3, 2) - 2)
})
test('reactions raise the line, harmless touches lower it, and the band narrows', () => {
  const log = (reacted: boolean, temp: number): LineLog => ({ day: 3, cycle: 3, temp, reacted }), none = bandAt(posterior('touch', []), 3, 3)
  const up = bandAt(posterior('touch', Array(4).fill(log(true, 25))), 3, 3), down = bandAt(posterior('touch', Array(4).fill(log(false, 17))), 3, 3)
  assert.ok(up.mid > none.mid + 1 && down.mid < none.mid - 1)
  const both = bandAt(posterior('touch', [...Array(5).fill(log(true, 19)), ...Array(5).fill(log(false, 24))]), 3, 3); assert.ok(both.hi - both.lo < none.hi - none.lo)
})
test('one mistaken entry among ten does not take over', () => {
  const good: LineLog[] = Array.from({ length: 10 }, (_, i) => ({ day: 3, cycle: 3, temp: 15 + i * 1.2, reacted: 15 + i * 1.2 < 21 }))
  const a = bandAt(posterior('touch', good), 3, 3).mid, b = bandAt(posterior('touch', [...good, { day: 3, cycle: 3, temp: 29, reacted: true }]), 3, 3).mid; assert.ok(Math.abs(a - b) < 2.5, `${a} ${b}`)
})
test('chance falls as contact gets warmer and stays in 0..1', () => {
  const p = posterior('touch', []); let last = 1; for (let t = 5; t <= 34; t++) { const c = chance(p, 3, 3, [t]); assert.ok(c <= last + 1e-12 && c >= 0); last = c }
  assert.equal(levelOf(.1), 'fine'); assert.equal(levelOf(.3), 'maybe'); assert.equal(levelOf(.6), 'bites')
})
test('the planner finds the cheapest cover: checked against brute force on 200 random homes', () => {
  const r = rng(5)
  for (let k = 0; k < 200; k++) {
    const risky = Array.from({ length: 6 }, (_, i) => ({ id: 't' + i, p: .6 + .4 * r() }))
    const fixes: Fix[] = Array.from({ length: 7 }, (_, i) => ({ id: 'f' + i, kind: 'gloves', name: '', how: '', effort: 1 + Math.round(r() * 20) / 10, helps: Object.fromEntries(risky.filter(() => r() < .45).map(t => [t.id, r() * .4])) }))
    const reach = risky.map(t => ({ t, best: Math.min(t.p, ...fixes.map(f => f.helps[t.id] ?? 1)) })).filter(x => x.best < x.t.p - .05).map(x => ({ id: x.t.id, goal: Math.max(.2, x.best + 1e-9) }))
    let best = Infinity
    for (let m = 0; m < 1 << fixes.length; m++) { const s = fixes.filter((_, i) => m >> i & 1), c = s.reduce((a, f) => a + f.effort, 0); if (c < best && reach.every(q => s.some(f => (f.helps[q.id] ?? 1) <= q.goal))) best = c }
    assert.ok(Math.abs(solvePlan(risky, fixes).effort - best) < 1e-9)
  }
})
test('drinks warm toward the room, never past it, and hot-water mixing balances', () => {
  const v = VESSELS[0], m = minutesTo(v, 250, 4, 21, 16); assert.ok(Math.abs(drinkAt(v, 250, 4, 21, m) - 16) < 1e-6); assert.ok(drinkAt(v, 250, 4, 21, 1e5) <= 21)
  assert.equal(minutesTo(v, 250, 4, 20, 24), Infinity); assert.equal(minutesTo(v, 250, 18, 21, 16), 0)
  const h = hotWaterMl(200, 4, 20, 70); assert.ok(Math.abs((200 * 4 + h * 70) / (200 + h) - 20) < 1e-9)
})
test('gloves shorten the time below the line on the sample trip', () => {
  const s = sampleState('C'), d = deriveFresh(s), hrs = Array.from({ length: 24 }, () => ({ time: '', temp: -8, wind: 4 })), run = (g: string) => runOuting(DEFAULT_LEGS.map(l => ({ ...l, glove: g })), 9, hrs, 30, d.touch, 3, 4, 20, d.band.mid)
  const bare = run('none'), ski = run('winter'); assert.ok(bare.under > ski.under); assert.ok(bare.coldest < ski.coldest)
  assert.ok(bare.under <= bare.trace.min.at(-1)!)
})
test('contact temperatures are sane for the whole library', () => { for (const t of LIBRARY) { const v = median(contactTemps(t, 4, 30)); assert.ok(v > 3 && v < 32, `${t.id} ${v}`) } assert.ok(median(contactTemps(lib('can'), 4, 30)) < median(contactTemps(lib('juice-carton'), 4, 30))) })
