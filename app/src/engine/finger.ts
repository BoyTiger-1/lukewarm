// Temperature of a bare or gloved finger in cold air: one heat store, air on the outside, blood on the inside.
export interface FingerParams {
  vRoom: number   // effective air speed that reproduces the 5 C chamber data, m/s
  qBase: number   // blood heat once vessels have narrowed, W/m3
  qWarm: number   // extra blood heat at the start, W/m3
  tau: number     // time for vessels to narrow, s
}
const R = 8e-3, RC = 3.6e6, SV = 2 / R
/** Outside heat transfer for a finger-sized cylinder: Hilpert correlation plus 5 W/m2K for radiation. */
export function airH(v: number): number {
  const Re = Math.max(v, 0.15) * 2 * R / 1.38e-5
  const Nu = Re < 4000 ? 0.683 * Re ** 0.466 : 0.193 * Re ** 0.618
  return Nu * 0.0245 / (2 * R) + 5
}
export interface AirSegment { minutes: number; air: number; wind: number; glove: number } // glove: m2K/W, 0 = bare
export interface FingerTrace { min: number[]; temp: number[] }
export function simulateFinger(segs: AirSegment[], start: number, p: FingerParams, stepS = 10): FingerTrace {
  const min = [0], temp = [start]
  let T = start, t = 0, cold = 0 // cold: seconds of vessel narrowing accumulated
  for (const s of segs) {
    const h = 1 / (1 / airH(s.wind) + s.glove)
    const n = Math.max(1, Math.round(s.minutes * 60 / stepS)), dt = s.minutes * 60 / n
    for (let i = 0; i < n; i++) {
      cold = s.air < 18 ? cold + dt : Math.max(0, cold - 2 * dt)
      const flow = Math.exp(-cold / p.tau)
      // Blood can only warm the finger towards ~34 C; heat supply fades as it gets there.
      // exact step for the linear part keeps this stable for any dt
      const kq = (p.qBase + p.qWarm * flow) / 24, a = (h * SV + kq) / RC, eq = (h * SV * s.air + kq * 34) / (h * SV + kq)
      T = eq + (T - eq) * Math.exp(-a * dt); t += dt; min.push(t / 60); temp.push(T)
    }
  }
  return { min, temp }
}
export const tempAt = (tr: FingerTrace, m: number): number => {
  let i = tr.min.findIndex(x => x >= m - 1e-9); if (i < 0) i = tr.min.length - 1; return tr.temp[i]
}
