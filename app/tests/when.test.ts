import { test } from 'node:test'
import assert from 'node:assert/strict'
import { easyFrom, usual, wishTemps, WISHES, easyBelow } from '../src/engine/when.ts'
import { fold, toICS } from '../src/engine/ics.ts'
import { bandAt, chance, posterior } from '../src/engine/line.ts'
import { addDays, blank, deriveFresh, importState, sampleState, tempsFor, today, withFix } from '../src/store.ts'
import { median } from '../src/engine/home.ts'
const s = sampleState('F'), d = deriveFresh(s)
test('the easy day is never before day three, stays easy after, and sits inside its range', () => {
  for (const w of WISHES) { const temps = wishTemps(w, s.climate, 30), a = easyFrom(d[w.channel], temps, 4, 14), top = easyBelow(usual(d[w.channel], temps)); if (a.day === null) { assert.ok(a.p[13] >= top); continue } assert.ok(a.day >= 3); assert.ok(a.p.slice(a.day - 1).every(x => x < top), w.id); assert.ok(a.early <= a.late) }
})
test("the care team's number of days is a floor, never shortened by the estimate", () => {
  const temps = [4], free = easyFrom(d.sip, temps, 4, 21); for (const n of [0, 3, 7, 12, 20]) { const a = easyFrom(d.sip, temps, 4, 21, n); assert.ok(a.day! >= n + 1); assert.ok(a.day! >= free.day!); assert.equal(a.held, n + 1 > free.day!); assert.ok(a.early >= n + 1) }
  assert.equal(easyFrom(d.sip, temps, 4, 14, 14).day, null) // the rule runs to the next infusion: no day to offer
})
test('colder drinks never become easy sooner', () => { const at = (t: number) => easyFrom(d.sip, [t], 4, 28).day ?? 99; for (let t = 0; t < 20; t += 2) assert.ok(at(t) >= at(t + 2), `${t}`) })
test('with nothing logged, a fridge-cold drink is risky on day 3 and mostly back to usual by day 14', () => { const p = posterior('sip', []), base = usual(p, [4]); assert.ok(chance(p, 3, 4, [4]) > .5); assert.ok(chance(p, 14, 4, [4]) - base < .15) })
test('calendar file: whole days, escaped text, short lines', () => {
  const t = toICS([{ start: '2026-12-30', days: 3, title: 'Gloves days', note: 'Cold, wind; and a very long note that has to be folded because calendar programs refuse lines over 75 bytes: ünïcode' }], new Date('2026-12-22T10:00:00Z'))
  assert.match(t, /DTSTART;VALUE=DATE:20261230\r\n/); assert.match(t, /DTEND;VALUE=DATE:20270102\r\n/); assert.match(t, /Cold\\, wind\\; and/); assert.ok(t.endsWith('END:VCALENDAR\r\n')); for (const l of t.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75, l)
  assert.equal(fold('é'.repeat(200)).replace(/\r\n /g, ''), 'é'.repeat(200))
})
test('a covered touch is logged at the covered temperature', () => { const t = s.touches.find(x => x.id === 'front-door')!, fix = d.plan.assigned['front-door'], a = withFix(s, t, fix, d.touch, 3, 4); assert.ok(a.contact > median(tempsFor(s, t)) + 10) })
test('team days survive a backup; nonsense is dropped', () => { const c = { ...blank(), ready: true, teamDays: 5 }; assert.equal(importState(JSON.stringify(c)).teamDays, 5); for (const x of [-1, 99, 'x', null]) assert.equal(importState(JSON.stringify({ ...c, teamDays: x })).teamDays, 0) })
test('before the first infusion the plan is made for day three', () => { const x = { ...sampleState('F'), logs: [], firstDate: addDays(today(), 5) }, e = deriveFresh(x); assert.deepEqual(e.dc, { cycle: 0, day: 0 }); assert.ok(e.risky.length > 5); assert.equal(e.band.mid, bandAt(e.touch, 3, 1).mid) })
