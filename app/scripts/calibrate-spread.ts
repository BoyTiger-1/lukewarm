import { readFileSync } from 'node:fs'
import { simulateTouch, timeTo, type TouchParams } from '../src/engine/touch.ts'
import { normals, quantile } from '../src/engine/stats.ts'
import { nelderMead } from './neldermead.ts'
const D = JSON.parse(readFileSync(new URL('../../research/data/geng2006_table4.json', import.meta.url), 'utf8')).rows
export type Spread = { t0: number; hc: number; ks: number }
const Z = normals(30, 3)
export const draw = (p: TouchParams, s: Spread): TouchParams[] => Z.map(z => ({ ...p, t0: Math.min(35.5, p.t0 + z[0] * s.t0), hc: p.hc * Math.exp(z[1] * s.hc), ks: p.ks * Math.exp(z[2] * s.ks) }))
export function quartiles(mats: string[], p: TouchParams, s: Spread) {
  const ps = draw(p, s), out: { m: string; ts: number; lv: number; obs: number[]; pred: number[] }[] = []
  for (const r of D) if (mats.includes(r.m)) {
    const runs = ps.map(q => simulateTouch({ mat: r.m, tObj: r.ts, seconds: 240, sensorLag: 0.47 }, q))
    for (const [k, lv] of [['t15', 15], ['t7', 7], ['t0', 0]] as const) if (r[k] && r[k][1] <= 120) { const t = runs.map(x => Math.min(1000, timeTo(x, lv))); out.push({ m: r.m, ts: r.ts, lv, obs: r[k], pred: [.25, .5, .75].map(q => quantile(t, q)) }) }
  }
  return out
}
export function fitSpread(mats: string[], p: TouchParams): Spread {
  const un = (v: number[]) => ({ t0: Math.exp(v[0]), hc: Math.exp(v[1]), ks: Math.exp(v[2]) })
  const f = (v: number[]) => quartiles(mats, p, un(v)).reduce((s, q) => s + (Math.log(q.obs[2] / q.obs[0]) - Math.min(6, Math.log(q.pred[2] / q.pred[0]))) ** 2, 0) + 0.3 * ((v[0] - Math.log(2.5)) ** 2 + (v[1] - Math.log(.4)) ** 2 + (v[2] - Math.log(.25)) ** 2)
  return un(nelderMead(f, [Math.log(2.5), Math.log(.4), Math.log(.25)], [.3, .3, .3], 70).x)
}
