// Simulated patients only. There is no public dataset of day-by-day cold thresholds during chemotherapy, so this tests
// whether the learner works when reality does NOT follow its own formula: a different decay law, noisier people,
// contact temperatures that are off by ~2 C, some forgotten or mistaken logs.
import { posterior, bandAt, chance, type LineLog } from '../src/engine/line.ts'
import { rng, qnorm } from '../src/engine/stats.ts'
export function simulateLearner(nPatients = 300, seed = 7) {
  const r = rng(seed), z = () => qnorm(Math.min(.9999, Math.max(.0001, r())))
  const res: Record<string, { abs: number[]; in80: number; n: number }> = { none: { abs: [], in80: 0, n: 0 }, '6': { abs: [], in80: 0, n: 0 }, '15': { abs: [], in80: 0, n: 0 }, '30': { abs: [], in80: 0, n: 0 } }
  const dec = { learned: { hit: 0, bad: 0, fa: 0, ok: 0 }, prior: { hit: 0, bad: 0, fa: 0, ok: 0 }, rule: { hit: 0, bad: 0, fa: 0, ok: 0 } }
  for (let k = 0; k < nPatients; k++) {
    const base = 13 + 3.5 * z(), amp = Math.max(1, 9 + 4 * z()), half = 1.5 + 5 * r(), pow = 0.8 + 1.4 * r(), first = 0.3 + 0.5 * r(), bias = 1.2 * z()
    const truth = (day: number, cyc: number) => Math.min(31, base + amp * (cyc === 1 ? first : 1) * (day <= 3 ? 0.6 + 0.4 * day / 3 : Math.exp(-Math.log(2) * ((day - 3) / half) ** pow)))
    const mk = (cyc: number): LineLog => { const day = 1 + Math.floor(r() * 14), felt = 4 + 26 * r(), pr = 1 / (1 + Math.exp((felt - truth(day, cyc)) / 1.8)); return { day, cycle: cyc, temp: felt + bias + 1.5 * z(), sd: 1.5, reacted: r() < 0.05 ? r() < 0.5 : r() < pr } }
    const logs: LineLog[] = [...Array.from({ length: 6 }, () => mk(2)), ...Array.from({ length: 9 }, () => mk(3)), ...Array.from({ length: 15 }, () => mk(4))]
    const posts = { none: posterior('touch', []), '6': posterior('touch', logs.slice(0, 6)), '15': posterior('touch', logs.slice(0, 15)), '30': posterior('touch', logs) }
    for (const [name, p] of Object.entries(posts)) for (let d = 1; d <= 14; d++) { const b = bandAt(p, d, 5), t = truth(d, 5) + bias; res[name].abs.push(Math.abs(b.mid - t)); res[name].n++; if (t >= b.lo && t <= b.hi) res[name].in80++ }
    for (let i = 0; i < 40; i++) { const l = mk(5), day = l.day, t = l.temp
      const add = (o: typeof dec.rule, flag: boolean) => { if (l.reacted) flag ? o.hit++ : o.bad++; else flag ? o.fa++ : o.ok++ }
      add(dec.learned, chance(posts['15'], day, 5, [t - 1.5, t, t + 1.5]) > 0.3); add(dec.prior, chance(posts.none, day, 5, [t - 1.5, t, t + 1.5]) > 0.3)
      add(dec.rule, t < 22) }
  }
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length
  return { patients: nPatients, lineError: Object.fromEntries(Object.entries(res).map(([k, v]) => [k, { mae: +mean(v.abs).toFixed(2), cover80: +(v.in80 / v.n).toFixed(3) }])),
    decisions: Object.fromEntries(Object.entries(dec).map(([k, v]) => [k, { reactionsFlagged: +(v.hit / (v.hit + v.bad)).toFixed(3), needlessWarnings: +(v.fa / (v.fa + v.ok)).toFixed(3) }])) }
}
if (import.meta.main) console.log(JSON.stringify(simulateLearner(), null, 1))
