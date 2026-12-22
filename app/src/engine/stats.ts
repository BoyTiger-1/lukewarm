export function halton(i: number, b: number): number { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b) } return r }
/** Inverse normal CDF (Acklam). */
export function qnorm(p: number): number {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239]
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572]
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783]
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416]
  if (p < 0.02425) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1) }
  if (p > 1 - 0.02425) return -qnorm(1 - p)
  const q = p - 0.5, r = q * q
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
}
export const normals = (n: number, dims: number): number[][] => {
  const P = [2, 3, 5, 7, 11, 13]; return Array.from({ length: n }, (_, i) => Array.from({ length: dims }, (_, d) => qnorm(halton(i + 1, P[d]))))
}
export function quantile(a: number[], q: number): number { const s = [...a].sort((x, y) => x - y); const h = (s.length - 1) * q, i = Math.floor(h); if (i + 1 >= s.length || s[i] === s[i + 1]) return s[i]; return s[i] + (h - i) * (s[i + 1] - s[i]) }
export function weightedQuantile(v: number[], w: number[], q: number): number {
  const o = v.map((x, i) => [x, w[i]]).sort((a, b) => a[0] - b[0]); const tot = w.reduce((a, b) => a + b, 0); let c = 0
  for (const [x, y] of o) { c += y; if (c >= q * tot) return x } return o[o.length - 1][0]
}
/** Small seeded generator, for tests and simulations only. */
export function rng(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
