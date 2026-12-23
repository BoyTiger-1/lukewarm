// The cold line: the contact temperature below which touching something is more likely than not to set off a reaction.
//
// It moves. It jumps up after each infusion, peaks around day 3, then sinks back (shape from the N08CB trial, Pachman
// et al. 2015). How high it goes and how slowly it sinks differ a lot between people and are not known in advance, so
// we keep 3,000 candidate histories and re-weight them by what the person actually logged.
import { normals, weightedQuantile } from './stats.ts'

export interface Particle { base: number; amp: number; tau: number }
export interface LineLog { day: number; cycle: number; temp: number; sd?: number; reacted: boolean } // temp: predicted contact temperature (or drink temperature)
export interface LineBand { lo: number; mid: number; hi: number }
export type Channel = 'touch' | 'sip'

const N = 3000
const WIDTH = 1.3 // softness of the line, C
// Priors. base: healthy cold pain starts somewhere between 23 and 14 C in contact studies (Havenith 1992 via Geng 2006), mostly near 15.
// amp: 20 C on the hand already hurts many patients (Attal 2009), so the peak usually lands between 17 and 26 C.
const PRIOR: Record<Channel, { base: [number, number]; amp: [number, number]; tau: [number, number] }> = {
  touch: { base: [13, 3.4], amp: [Math.log(8), 0.5], tau: [Math.log(3.5), 0.55] },
  // Swallowing: healthy people manage ice water, so the resting line sits below 0. The rise is set so that a fridge-cold drink is a
  // coin toss at the cycle 1 peak and near certain later (Pachman 2015: 71% had discomfort swallowing cold in cycle 1). Our judgment.
  sip: { base: [-8, 4], amp: [Math.log(26), 0.3], tau: [Math.log(3), 0.5] },
}
const Z = normals(N, 3)
const cache = new Map<Channel, Particle[]>()
export function particles(ch: Channel): Particle[] {
  let p = cache.get(ch)
  if (!p) { const q = PRIOR[ch]; p = Z.map(z => ({ base: q.base[0] + q.base[1] * z[0], amp: Math.exp(q.amp[0] + q.amp[1] * z[1]), tau: Math.exp(q.tau[0] + q.tau[1] * z[2]) })); cache.set(ch, p) }
  return p
}
/** Day 1 is infusion day. */
export function courseShape(day: number, cycle: number, tau: number): number {
  if (day < 1) return 0
  const rise = day <= 1 ? 0.75 : day <= 2 ? 0.92 : 1
  const linger = tau * (1 + 0.06 * (Math.min(cycle, 12) - 1)) // later cycles tend to linger longer
  return (cycle <= 1 ? 0.5 : 1) * (day <= 3 ? rise : Math.exp(-(day - 3) / linger))
}
export const lineAt = (p: Particle, day: number, cycle: number): number => Math.min(31, p.base + p.amp * courseShape(day, cycle, p.tau))
export const pReact = (temp: number, line: number, sd = 0): number => 1 / (1 + Math.exp((temp - line) / Math.sqrt(WIDTH ** 2 + (0.6 * sd) ** 2)))

export interface Posterior { ps: Particle[]; w: number[]; n: number; ess: number }
export function posterior(ch: Channel, logs: LineLog[]): Posterior {
  const ps = particles(ch), lw = new Float64Array(ps.length)
  for (const l of logs) for (let i = 0; i < ps.length; i++) {
    const p = pReact(l.temp, lineAt(ps[i], l.day, l.cycle), (l.sd ?? 1.5) + 1)
    // Each entry counts for three quarters of its face value: entries from one person are not independent.
    // 6% of entries are assumed to be plain wrong, so one odd day cannot take over.
    lw[i] += 0.75 * Math.log(0.03 + 0.94 * (l.reacted ? p : 1 - p))
  }
  const mx = Math.max(...lw); const w = Array.from(lw, x => Math.exp(x - mx)); const s = w.reduce((a, b) => a + b, 0)
  for (let i = 0; i < w.length; i++) w[i] /= s
  return { ps, w, n: logs.length, ess: 1 / w.reduce((a, b) => a + b * b, 0) }
}
export function bandAt(post: Posterior, day: number, cycle: number): LineBand {
  const v = post.ps.map(p => lineAt(p, day, cycle))
  return { lo: weightedQuantile(v, post.w, 0.1), mid: weightedQuantile(v, post.w, 0.5), hi: weightedQuantile(v, post.w, 0.9) }
}
/** Chance of a reaction when contact temperature is one of `temps` (equally likely), averaging over what we do not know. */
export function chance(post: Posterior, day: number, cycle: number, temps: number[]): number {
  let s = 0
  for (let i = 0; i < post.ps.length; i++) if (post.w[i] > 1e-6) { const L = lineAt(post.ps[i], day, cycle); let q = 0; for (const t of temps) q += pReact(t, L); s += post.w[i] * q / temps.length }
  return s
}
