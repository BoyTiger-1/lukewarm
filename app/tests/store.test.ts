import { test } from 'node:test'
import assert from 'node:assert/strict'
import { addDays, blank, dayCycle, daysBetween, dayHours, dayMean, deriveFresh, importState, infusions, parse, iso, sampleState, today } from '../src/store.ts'
import { pack, unpack } from '../src/card.ts'
test('dates survive month ends, leap days and clock changes', () => {
  assert.equal(addDays('2028-02-28', 1), '2028-02-29'); assert.equal(addDays('2026-12-31', 1), '2027-01-01')
  assert.equal(daysBetween('2027-03-13', '2027-03-15'), 2); assert.equal(daysBetween('2026-10-31', '2026-11-02'), 2); assert.equal(iso(parse('2027-01-05')), '2027-01-05')
})
test('infusion day is day 1, and a postponed cycle moves the ones after it', () => {
  const s = { ...blank(), firstDate: '2026-11-02', everyDays: 14, totalCycles: 4 }
  assert.deepEqual(dayCycle(s, '2026-11-02'), { cycle: 1, day: 1 }); assert.deepEqual(dayCycle(s, '2026-11-15'), { cycle: 1, day: 14 }); assert.deepEqual(dayCycle(s, '2026-11-16'), { cycle: 2, day: 1 }); assert.deepEqual(dayCycle(s, '2026-11-01'), { cycle: 0, day: 0 })
  assert.deepEqual(infusions({ ...s, skips: { 2: 7 } }), ['2026-11-02', '2026-11-23', '2026-12-07', '2026-12-21'])
})
test('the sample person is on day 3 of cycle 4 and every risky touch is answered', () => {
  const s = sampleState('F'), d = deriveFresh(s); assert.deepEqual(d.dc, { cycle: 4, day: 3 }); assert.ok(d.risky.length > 10); assert.ok(d.band.lo < d.band.mid && d.band.mid < d.band.hi)
  for (const a of d.risky) assert.ok(d.after[a.touch.id].p <= a.p + 1e-9)
})
test('ruling out a fix gives a plan without it', () => {
  const s = sampleState('F'), d = deriveFresh(s), out = d.plan.chosen[0].id, e = deriveFresh({ ...s, excluded: [out] }); assert.ok(!e.plan.chosen.some(f => f.id === out)); assert.ok(e.plan.effort >= d.plan.effort || e.risky.some(a => e.after[a.touch.id].level !== 'fine'))
})
test('a saved copy comes back the same; broken ones are refused', () => {
  const s = { ...blank(), ready: true, logs: [{ id: 'a', date: today(), channel: 'touch' as const, name: 'Soda can', temp: 12, felt: 1 as const }] }, r = importState(JSON.stringify(s)); assert.deepEqual(r.logs, s.logs); assert.deepEqual(r.touches, s.touches)
  const break_ = (f: (x: any) => void) => { const c = JSON.parse(JSON.stringify(s)); f(c); assert.throws(() => importState(JSON.stringify(c))) }
  break_(c => { c.v = 9 }); break_(c => { c.firstDate = '2026-13-40' }); break_(c => { c.touches[0].mat = 'plutonium' }); break_(c => { c.logs[0].temp = null }); break_(c => { c.logs[0].felt = 7 }); break_(c => { c.climate = {} }); assert.throws(() => importState('not json'))
})
test('a helper card survives its link, with accents; damaged links are refused', () => {
  const c = { n: 'Zoë', l: 21.3, u: 'F' as const, f: ['Knit gloves'], x: ['Soda can'], d: '2026-12-22' }; assert.deepEqual(unpack(pack(c)), c); assert.match(pack(c), /^[\w-]+$/); assert.equal(unpack(pack(c).slice(0, -9)), null); assert.equal(unpack('%%%'), null); assert.equal(unpack(pack({ ...c, l: null } as any)), null)
})
test('forecast days line up with the calendar', () => { const f = { fetched: '', start: '2026-12-22', temp: Array.from({ length: 48 }, (_, i) => i), wind: Array(48).fill(2) }; assert.equal(dayHours(f, '2026-12-23')[0].temp, 24); assert.equal(dayHours(f, '2026-12-21').length, 0); assert.equal(dayMean(f, '2026-12-30'), null) })
