import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { build, IDS, type Zone } from '../src/world/rooms.ts'
import { LIBRARY } from '../src/engine/home.ts'
import { anchorOf, frostOf, route, standing, WALK, zoneOf } from '../src/place.ts'
import { act, clearUndo, deriveFresh, get, importState, lastUndo, sampleState, set, takeBack } from '../src/store.ts'
test('every room: sound geometry, and baked light for exactly its corners', () => {
  for (const z of WALK) { const b = build(z as Zone), n = [...b.parts.values()].reduce((s, p) => s + p.n, 0), light = gunzipSync(readFileSync(new URL(`../public/light/${z}.bin`, import.meta.url))); assert.equal(light.length, n * 4, `${z}: run npm run bake`); assert.ok(existsSync(new URL(`../public/rooms/${z}.webp`, import.meta.url))) }
})
test('everything in the library has a place in the drawn house', () => { for (const t of LIBRARY) assert.ok(IDS.includes(t.id), t.id); for (const t of LIBRARY) assert.ok((WALK as string[]).includes(zoneOf(t))) })
test('things people add get a spot until the table is full, then stay in the list', () => {
  const own = (i: number) => ({ ...structuredClone(LIBRARY[0]), id: 'own-' + i, room: 'Kitchen' as const }), touches = [0, 1, 2, 3].map(own); assert.deepEqual(touches.map(t => anchorOf({ touches }, t)), ['own1-kitchen', 'own2-kitchen', 'own3-kitchen', null])
})
test('frost: none when fine, deeper the further below the line, gone once a change is in place', () => {
  const s = sampleState('F'), d = deriveFresh(s), line = d.band.mid, cold = d.list.filter(a => a.contact < line); assert.ok(cold.length); for (const a of cold) assert.ok(frostOf(a, line) > .4)
  const all = { ...s, done: d.plan.chosen.map(f => f.id) }, left = cold.filter(a => frostOf(standing(all, d, a), line) > .4); assert.ok(left.length < cold.length / 4, String(left.length))
  const [x, y] = [...cold].sort((a, b) => a.contact - b.contact); assert.ok(frostOf(x, line) >= frostOf(y, line))
})
test('addresses: rooms, things, check-ins, papers and nonsense', () => {
  const s = sampleState('F'); assert.deepEqual(route(['kitchen'], s), { view: 'kitchen', focus: null, sheet: '' }); assert.deepEqual(route(['thing', 'can'], s), { view: 'kitchen', focus: 'can', sheet: 'thing', arg: 'can' }); assert.equal(route(['checkin', 'bath'], s).view, 'bath'); assert.equal(route([''], s).sheet, 'porch'); assert.equal(route(['nonsense'], s).sheet, 'lost'); assert.equal(route(['thing', 'gone'], s).view, 'living')
})
test('undo puts back exactly what was there, once', () => { set(sampleState('F')); const before = get().logs; act('Entry deleted.', { logs: before.slice(1) }); assert.equal(get().logs.length, before.length - 1); assert.equal(lastUndo()?.label, 'Entry deleted.'); takeBack(); assert.deepEqual(get().logs, before); assert.equal(lastUndo(), null); act('x', { done: ['a'] }); clearUndo(); takeBack(); assert.deepEqual(get().done, ['a']) })
test('questions and the packed bag survive a backup; junk in them is dropped', () => { const s = { ...sampleState('F'), questions: ['Why?'], bag: ['2026-12-01:gloves'] }; const r = importState(JSON.stringify(s)); assert.deepEqual([r.questions, r.bag], [s.questions, s.bag]); const j = importState(JSON.stringify({ ...s, questions: [1, null, 'ok'], bag: 'no' })); assert.deepEqual(j.questions, ['ok']); assert.deepEqual(j.bag, []) })
