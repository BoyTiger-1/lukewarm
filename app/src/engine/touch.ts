// Transient heat flow between a fingertip and the thing it touches.
//
// A one-dimensional column runs from the finger bone, through fat, dermis and epidermis, across a
// contact resistance (plus any glove or sleeve), and into the object. It is solved implicitly, so
// it is stable at any time step. Heat arriving sideways through the object is handled with a
// quasi-2D relaxation term, which is what makes a thin steel shelf behave differently from a slab.
import { material } from './materials.ts'

export interface TouchParams {
  hc: number      // contact conductance, W/m2K, bare fingertip on a hard surface
  t0: number      // fingertip temperature just before contact, C
  ks: number      // multiplier on tissue conductivity
  w: number       // how much of the reported contact temperature is skin (rest is object surface)
  perf: number    // blood heat delivered to compressed tissue, W/m3K
}
export interface Cover { r: number; c: number } // thermal resistance m2K/W, areal heat capacity J/m2K
export interface TouchInput {
  mat: string; tObj: number; seconds: number
  thickness?: number   // m; omitted = effectively a solid block
  backing?: string     // material behind a thin wall (water behind a bottle wall)
  cover?: Cover | null
  sensorLag?: number   // s; only used when comparing with thermocouple data
}
export interface TouchResult { t: number[]; skin: number[]; contact: number[]; min: number; at: (s: number) => number }

const TISSUE = [ // thickness m, k, rc  (epidermis thickness: mean 0.34 mm, Sudhakaran & Kim 2024)
  { d: 0.34e-3, k: 0.24, rc: 4.0e6 },
  { d: 1.2e-3, k: 0.45, rc: 3.8e6 },
  { d: 5.5e-3, k: 0.22, rc: 2.4e6 },
]
const CONTACT_RADIUS = 8.7e-3 // 2.37 cm2 mean contact area, Geng et al. 2006 Table 2
const LATERAL = (2.405 / CONTACT_RADIUS) ** 2
const CORE = 34

function grid(depth: number, first: number, growth: number): number[] {
  const out: number[] = []; let s = 0, d = first
  while (s + d < depth && out.length < 60) { out.push(d); s += d; d *= growth }
  const rest = depth - s
  if (rest > 0) { if (out.length && rest < out[out.length - 1] * 0.5) out[out.length - 1] += rest; else out.push(rest) }
  return out
}

export function simulateTouch(inp: TouchInput, p: TouchParams): TouchResult {
  // --- cells, ordered from finger core to deep object ---
  const dz: number[] = [], k: number[] = [], rc: number[] = [], isObj: boolean[] = []
  const skinCells: { dz: number; k: number; rc: number }[] = []
  let depth = 0
  for (const cell of grid(TISSUE[0].d + TISSUE[1].d + TISSUE[2].d, 0.05e-3, 1.25)) {
    const mid = depth + cell / 2
    const layer = mid < TISSUE[0].d ? TISSUE[0] : mid < TISSUE[0].d + TISSUE[1].d ? TISSUE[1] : TISSUE[2]
    skinCells.push({ dz: cell, k: layer.k * p.ks, rc: layer.rc }); depth += cell
  }
  for (const c of skinCells.reverse()) { dz.push(c.dz); k.push(c.k); rc.push(c.rc); isObj.push(false) }
  const iSkin = dz.length - 1
  const m = material(inp.mat)
  const push = (L: number, mm: { k: number; rc: number }, first: number) => {
    for (const c of grid(L, first, 1.3)) { dz.push(c); k.push(mm.k); rc.push(mm.rc); isObj.push(true) }
  }
  if (inp.thickness && inp.thickness < 0.08) {
    push(inp.thickness, m, Math.min(0.1e-3, inp.thickness / 4))
    if (inp.backing) push(0.05, material(inp.backing), 0.2e-3)
  } else push(0.09, m, 0.1e-3)
  const iObj = iSkin + 1, n = dz.length

  // --- conductances between neighbours ---
  const g = new Float64Array(n - 1)
  for (let i = 0; i < n - 1; i++) g[i] = 1 / (dz[i] / (2 * k[i]) + dz[i + 1] / (2 * k[i + 1]))
  const cov = inp.cover ?? null
  // A cover replaces the hard contact by skin-cover-object; its own heat capacity buys a little time.
  const rIface = 1 / p.hc + (cov ? cov.r : 0)
  g[iSkin] = 1 / (dz[iSkin] / (2 * k[iSkin]) + rIface + dz[iObj] / (2 * k[iObj]))

  const T = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    if (isObj[i]) T[i] = inp.tObj
    else { // mild gradient from core to surface
      let below = 0; for (let j = i; j <= iSkin; j++) below += dz[j]
      T[i] = p.t0 + (CORE - p.t0) * Math.min(1, below / depth) * 0.35
    }
  }
  const cap = new Float64Array(n)
  for (let i = 0; i < n; i++) cap[i] = rc[i] * dz[i]
  if (cov) cap[iSkin] += cov.c / 2

  const ts = [0], skin = [p.t0], contact = [p.t0]
  const a = new Float64Array(n), b = new Float64Array(n), c = new Float64Array(n), d = new Float64Array(n)
  let t = 0, dt = 0.02, lagged = p.t0
  while (t < inp.seconds - 1e-9) {
    dt = Math.min(dt * 1.06, 1.5, inp.seconds - t)
    for (let i = 0; i < n; i++) {
      const gl = i > 0 ? g[i - 1] : 0, gr = i < n - 1 ? g[i] : 0
      const ci = cap[i] / dt
      let src = 0, sink = 0
      if (isObj[i]) { const s = k[i] * LATERAL * dz[i]; sink = s; src = s * inp.tObj }
      else { sink = p.perf * dz[i]; src = p.perf * dz[i] * CORE }
      a[i] = -gl; c[i] = -gr; b[i] = ci + gl + gr + sink; d[i] = ci * T[i] + src
    }
    for (let i = 1; i < n; i++) { const f = a[i] / b[i - 1]; b[i] -= f * c[i - 1]; d[i] -= f * d[i - 1] }
    T[n - 1] = d[n - 1] / b[n - 1]
    for (let i = n - 2; i >= 0; i--) T[i] = (d[i] - c[i] * T[i + 1]) / b[i]
    t += dt
    const flux = g[iSkin] * (T[iSkin] - T[iObj])
    const s = T[iSkin] - flux * dz[iSkin] / (2 * k[iSkin])
    const o = T[iObj] + flux * dz[iObj] / (2 * k[iObj])
    let tc = p.w * s + (1 - p.w) * (cov ? s : o)
    if (inp.sensorLag) { lagged += (tc - lagged) * (1 - Math.exp(-dt / inp.sensorLag)); tc = lagged }
    ts.push(t); skin.push(s); contact.push(tc)
  }
  const at = (x: number) => {
    if (x <= 0) return contact[0]
    let i = 1; while (i < ts.length - 1 && ts[i] < x) i++
    const f = Math.min(1, (x - ts[i - 1]) / (ts[i] - ts[i - 1])); return contact[i - 1] + f * (contact[i] - contact[i - 1])
  }
  return { t: ts, skin, contact, min: Math.min(...contact), at }
}

/** Seconds until contact temperature first falls to `level`; Infinity if it never does in the run. */
export function timeTo(r: TouchResult, level: number): number {
  for (let i = 1; i < r.t.length; i++) if (r.contact[i] <= level) {
    const f = (r.contact[i - 1] - level) / (r.contact[i - 1] - r.contact[i]); return r.t[i - 1] + f * (r.t[i] - r.t[i - 1])
  }
  return Infinity
}
