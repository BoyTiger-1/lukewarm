import { readFileSync } from 'node:fs'
import { simulateTouch, timeTo, type TouchParams } from '../src/engine/touch.ts'
import { nelderMead } from './neldermead.ts'
const D = JSON.parse(readFileSync(new URL('../../research/data/geng2006_table4.json', import.meta.url), 'utf8')).rows
const LV = [['t15', 15], ['t7', 7], ['t0', 0]] as const
export const CF: Record<string, number> = { aluminium: 21.18, steel: 7.27, nylon: 0.78, wood: 0.52 }
const unpack = (v: number[]): TouchParams => ({ hc: Math.exp(v[0]), t0: v[1], ks: Math.exp(v[2]), w: 1 / (1 + Math.exp(-v[3])), perf: Math.exp(v[4]) })
export function pairs(mats: string[], p: TouchParams) {
  const out: { m: string; ts: number; lv: number; obs: number[]; pred: number }[] = []
  for (const r of D) if (mats.includes(r.m)) {
    const s = simulateTouch({ mat: r.m, tObj: r.ts, seconds: 400, sensorLag: 0.47 }, p)
    for (const [k, lv] of LV) if (r[k] && r[k][1] <= 120) out.push({ m: r.m, ts: r.ts, lv, obs: r[k], pred: Math.min(400, timeTo(s, lv)) })
  }
  return out
}
const loss = (mats: string[]) => (v: number[]) => {
  const p = unpack(v)
  const reg = ((v[1] - 28) / 4) ** 2 + (v[2] / 0.35) ** 2 + ((v[4] - Math.log(2000)) / 1.5) ** 2 + ((v[0] - Math.log(1200)) / 1) ** 2
  return pairs(mats, p).reduce((s, q) => s + Math.min(4, Math.log(q.pred / q.obs[1]) ** 2), 0) + 0.1 * reg
}
export const fit = (mats: string[]) => unpack(nelderMead(loss(mats), [Math.log(1200), 28, 0, 1, Math.log(2000)], [0.4, 2, 0.2, 0.6, 0.6], 300).x)
const med = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2 }
if (import.meta.main) {
  for (const [tr, te] of [[['aluminium', 'nylon'], ['steel', 'wood']], [['steel', 'wood'], ['aluminium', 'nylon']]]) {
    const p = fit(tr); console.log(tr.join('+'), p)
    for (const set of [tr, te]) { const q = pairs(set, p)
      console.log(set === tr ? ' train' : ' TEST', q.length, 'median x-error', Math.exp(med(q.map(z => Math.abs(Math.log(z.pred / z.obs[1]))))).toFixed(2), 'in IQR', q.filter(z => z.pred >= z.obs[0] && z.pred <= z.obs[2]).length)
      for (const z of q) console.log('   ', z.m.padEnd(9), z.ts, z.lv, z.obs.join('/'), '->', z.pred.toFixed(1)) }
  }
}
