import { readFileSync } from 'node:fs'
import { simulateFinger, tempAt, type FingerParams } from '../src/engine/finger.ts'
import { nelderMead } from './neldermead.ts'
const D = JSON.parse(readFileSync(new URL('../../research/data/finger_air_5c.json', import.meta.url), 'utf8'))
const S: number[][] = D.finger_c_by_subject, M: number[] = D.minutes
const un = (v: number[]): FingerParams => ({ vRoom: Math.exp(v[0]), qBase: Math.exp(v[1]), qWarm: Math.exp(v[2]), tau: Math.exp(v[3]) })
const curve = (p: FingerParams, t0: number) => { const tr = simulateFinger([{ minutes: 90, air: D.air_c, wind: p.vRoom, glove: 0 }], t0, p); return M.map(m => tempAt(tr, m)) }
export function fitFinger(ids: number[]) {
  const f = (v: number[]) => { const p = un(v); let s = 0; for (const i of ids) { const c = curve(p, S[i][0]); for (let j = 1; j < M.length; j++) s += (c[j] - S[i][j]) ** 2 }
    return s / ids.length + 0.2 * (v[0] - Math.log(0.6)) ** 2 + 0.2 * (v[3] - Math.log(600)) ** 2 }
  const p = un(nelderMead(f, [Math.log(0.6), Math.log(3e4), Math.log(3e4), Math.log(600)], [.4, .4, .4, .4], 220).x)
  const sd = M.map((_, j) => Math.sqrt(ids.reduce((s, i) => s + (S[i][j] - curve(p, S[i][0])[j]) ** 2, 0) / (ids.length - 1)))
  return { p, sd }
}
export function evalFinger() {
  const folds = [[...S.keys()].filter(i => i % 2 === 0), [...S.keys()].filter(i => i % 2 === 1)]
  let ae: number[] = [], base: number[] = [], cov = 0, n = 0, early: number[] = []
  for (const k of [0, 1]) { const { p, sd } = fitFinger(folds[k])
    for (const i of folds[1 - k]) { const c = curve(p, S[i][0]); const pas = simulateFinger([{ minutes: 90, air: 5, wind: p.vRoom, glove: 0 }], S[i][0], { ...p, qBase: 1, qWarm: 1 })
      for (let j = 1; j < M.length; j++) { ae.push(Math.abs(c[j] - S[i][j])); if (M[j] <= 30) early.push(Math.abs(c[j] - S[i][j])); base.push(Math.abs(tempAt(pas, M[j]) - S[i][j])); n++; if (Math.abs(c[j] - S[i][j]) <= 1.282 * sd[j]) cov++ } } }
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length
  return { subjects: S.length, readings: n, mae: mean(ae), mae30: mean(early), maeNoBlood: mean(base), cover80: cov / n }
}
if (import.meta.main) { const f = fitFinger([...S.keys()]); console.log(f, curve(f.p, 31.5), M.map((_, j) => S.reduce((s, x) => s + x[j], 0) / S.length), evalFinger()) }
