export function nelderMead(f: (x: number[]) => number, x0: number[], step: number[], iters = 250): { x: number[]; fx: number } {
  const n = x0.length
  let S = [x0, ...x0.map((_, i) => x0.map((v, j) => v + (i === j ? step[i] : 0)))].map(x => ({ x, fx: f(x) }))
  for (let it = 0; it < iters; it++) {
    S.sort((a, b) => a.fx - b.fx)
    const c = Array.from({ length: n }, (_, j) => S.slice(0, n).reduce((s, p) => s + p.x[j], 0) / n)
    const w = S[n]; const mk = (t: number) => { const x = c.map((v, j) => v + t * (w.x[j] - v)); return { x, fx: f(x) } }
    const r = mk(-1)
    if (r.fx < S[0].fx) { const e = mk(-2); S[n] = e.fx < r.fx ? e : r }
    else if (r.fx < S[n - 1].fx) S[n] = r
    else { const k = mk(r.fx < w.fx ? -0.5 : 0.5); if (k.fx < Math.min(r.fx, w.fx)) S[n] = k
      else S = S.map((p, i) => i ? (() => { const x = p.x.map((v, j) => S[0].x[j] + 0.5 * (v - S[0].x[j])); return { x, fx: f(x) } })() : p) }
  }
  S.sort((a, b) => a.fx - b.fx); return S[0]
}
