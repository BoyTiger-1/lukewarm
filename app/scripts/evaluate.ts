// Fits the two thermal models, scores them on data they were not fitted to, and writes the numbers the app ships with.
// Run: node scripts/evaluate.ts   (about 2 minutes, one thread)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { fit, pairs, CF } from './calibrate-touch.ts'
import { fitSpread, quartiles } from './calibrate-spread.ts'
import { fitFinger, evalFinger } from './calibrate-finger.ts'
import { simulateLearner } from './simulate-line.ts'
import { simulateFinger, tempAt } from '../src/engine/finger.ts'
import { quantile } from '../src/engine/stats.ts'
const root = new URL('../../research/data/', import.meta.url)
const D = JSON.parse(readFileSync(new URL('geng2006_table4.json', root), 'utf8')).rows
type Q = { m: string; ts: number; lv: number; obs: number[] }
function solve(A: number[][], y: number[]): number[] { // least squares with a whisper of ridge
  const n = A[0].length, M = Array.from({ length: n }, (_, i) => [...Array.from({ length: n }, (_, j) => A.reduce((s, r) => s + r[i] * r[j], 0) + (i === j ? 1e-6 : 0)), A.reduce((s, r, k) => s + r[i] * y[k], 0)])
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (j !== i) { const f = M[j][i] / M[i][i]; for (let k = i; k <= n; k++) M[j][k] -= f * M[i][k] }
  return M.map((r, i) => r[n] / r[i])
}
const score = (rows: { obs: number[]; pred: number }[]) => ({ n: rows.length, typicalFactor: +Math.exp(quantile(rows.map(r => Math.abs(Math.log(r.pred / r.obs[1]))), .5)).toFixed(2), withinMiddleHalf: rows.filter(r => r.pred >= r.obs[0] && r.pred <= r.obs[2]).length })
const folds = [[['aluminium', 'nylon'], ['steel', 'wood']], [['steel', 'wood'], ['aluminium', 'nylon']]]
const heldOut: any[] = [], all: Record<string, { obs: number[]; pred: number; m: string }[]> = { physics: [], regression: [], tempOnly: [] }
for (const [tr, te] of folds) {
  const p = fit(tr), sp = fitSpread(tr, p), test = pairs(te, p), train = pairs(tr, p) as Q[]
  const fx = (q: Q, mat: boolean) => [1, q.ts, q.lv === 7 ? 1 : 0, q.lv === 0 ? 1 : 0, ...(mat ? [Math.log(CF[q.m]), (q.lv === 15 ? 0 : 1) * Math.log(CF[q.m])] : [])]
  const reg = (mat: boolean) => { const b = solve(train.map(q => fx(q, mat)), train.map(q => Math.log(q.obs[1]))); return (test as Q[]).map(q => ({ ...q, pred: Math.exp(fx(q, mat).reduce((s, x, i) => s + x * b[i], 0)) })) }
  all.physics.push(...test); all.regression.push(...reg(true)); all.tempOnly.push(...reg(false))
  for (const q of quartiles(te, p, sp)) heldOut.push({ m: q.m, ts: q.ts, lv: q.lv, obs: q.obs, pred: q.pred.map(x => +x.toFixed(2)) })
}
const touch: any = {}
for (const k of Object.keys(all)) touch[k] = { ...score(all[k]), byMaterial: Object.fromEntries(['aluminium', 'steel', 'nylon', 'wood'].map(m => [m, score(all[k].filter(r => r.m === m))])) }
const pAll = fit(['aluminium', 'steel', 'nylon', 'wood']), spread = fitSpread(['aluminium', 'steel', 'nylon', 'wood'], pAll)
const finger = evalFinger(), F = JSON.parse(readFileSync(new URL('finger_air_5c.json', root), 'utf8')), S: number[][] = F.finger_c_by_subject
const fAll = fitFinger([...S.keys()]), mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length
const half = fitFinger([...S.keys()].filter(i => i % 2 === 0)), odd = S.filter((_, i) => i % 2 === 1)
const tr = simulateFinger([{ minutes: 90, air: 5, wind: half.p.vRoom, glove: 0 }], mean(odd.map(s => s[0])), half.p)
const fingerCurve = F.minutes.map((m: number, j: number) => ({ m, obs: +mean(odd.map(s => s[j])).toFixed(2), lo: quantile(odd.map(s => s[j]), .1), hi: quantile(odd.map(s => s[j]), .9), pred: +tempAt(tr, m).toFixed(2) }))
const learner = simulateLearner(300, 2027)
const weather = JSON.parse(readFileSync(new URL('weather_eval.json', root), 'utf8'))
mkdirSync(new URL('../src/data/', import.meta.url), { recursive: true })
writeFileSync(new URL('../src/data/params.json', import.meta.url), JSON.stringify({ touch: pAll, spread, finger: fAll.p, fingerSd: fAll.sd }, null, 1))
writeFileSync(new URL('../src/data/evidence.json', import.meta.url), JSON.stringify({ touch, heldOut, finger, fingerCurve, learner, weather, tests: D.length }, null, 1))
console.log(JSON.stringify({ touch, finger, learner, pAll, spread, f: fAll.p }, null, 1))
