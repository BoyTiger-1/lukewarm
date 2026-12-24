// Works out how lamplight and dusk fall on every vertex of the house, with two bounces, and writes one small file per room.
//   node scripts/bake.ts [room ...]   (QUALITY=1 is the shipped setting; .25 is a quick look)
import { mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { build, ZONES, type Zone } from '../src/world/rooms.ts'
import { hash } from '../src/world/geo.ts'
const Q = Number(process.env.QUALITY ?? 1), OUT = new URL('../public/light/', import.meta.url); if (!existsSync(OUT)) mkdirSync(OUT, { recursive: true })
for (const z of (process.argv.slice(2).length ? process.argv.slice(2) : ZONES) as Zone[]) bake(z)

function bake(zone: Zone) {
  const t0 = performance.now(), b = build(zone), parts = [...b.parts.values()], N = parts.reduce((s, p) => s + p.n, 0), P = new Float32Array(N * 3), W = new Float32Array(N * 3), A = new Float32Array(N * 3), GL = new Uint8Array(N), tri: number[] = [], all: number[] = []; let o = 0
  for (const p of parts) { P.set(p.pos, o * 3); W.set(p.nor, o * 3); for (let i = 0; i < p.n; i++) { for (let k = 0; k < 3; k++) A[(o + i) * 3 + k] = (p.col[i * 3 + k] / 255) ** 2.2 * .92; GL[o + i] = p.kind[i] === 5 || p.kind[i] === 14 ? 1 : 0 } for (let t = 0; t < p.idx.length; t += 3) { all.push(p.idx[t] + o, p.idx[t + 1] + o, p.idx[t + 2] + o); if (!p.ghost[t / 3]) tri.push(p.idx[t] + o, p.idx[t + 1] + o, p.idx[t + 2] + o) } o += p.n }
  // ---- bounding volume tree ----
  const T = tri.length / 3, ord = new Uint32Array(T).map((_, i) => i), C = new Float32Array(T * 3), lo = new Float32Array(T * 3), hi = new Float32Array(T * 3)
  for (let i = 0; i < T; i++) for (let k = 0; k < 3; k++) { const x = P[tri[i * 3] * 3 + k], y = P[tri[i * 3 + 1] * 3 + k], w = P[tri[i * 3 + 2] * 3 + k]; lo[i * 3 + k] = Math.min(x, y, w); hi[i * 3 + k] = Math.max(x, y, w); C[i * 3 + k] = (lo[i * 3 + k] + hi[i * 3 + k]) / 2 }
  const nb = new Float32Array(T * 2 * 6), na = new Int32Array(T * 2), nc = new Int32Array(T * 2); let nn = 0
  const make = (s: number, e: number): number => { const me = nn++; const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], cn = [1e9, 1e9, 1e9], cx = [-1e9, -1e9, -1e9]; for (let i = s; i < e; i++) for (let k = 0; k < 3; k++) { const t = ord[i] * 3 + k; mn[k] = Math.min(mn[k], lo[t]); mx[k] = Math.max(mx[k], hi[t]); cn[k] = Math.min(cn[k], C[t]); cx[k] = Math.max(cx[k], C[t]) } for (let k = 0; k < 3; k++) { nb[me * 6 + k] = mn[k] - 1e-5; nb[me * 6 + 3 + k] = mx[k] + 1e-5 }
    const n = e - s; if (n <= 4) { na[me] = s; nc[me] = n; return me } const d = [0, 1, 2].map(k => cx[k] - cn[k]), ax = d[0] > d[1] ? (d[0] > d[2] ? 0 : 2) : d[1] > d[2] ? 1 : 2; let m = s + (n >> 1)
    // binned surface area split on the longest axis
    if (d[ax] > 1e-7) { const B = 16, cnt = new Int32Array(B), bb = Array.from({ length: B }, () => [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]), bin = (t: number) => Math.min(B - 1, Math.floor((C[t * 3 + ax] - cn[ax]) / d[ax] * B)); for (let i = s; i < e; i++) { const t = ord[i], q = bin(t); cnt[q]++; for (let k = 0; k < 3; k++) { bb[q][k] = Math.min(bb[q][k], lo[t * 3 + k]); bb[q][k + 3] = Math.max(bb[q][k + 3], hi[t * 3 + k]) } }
      const area = (x: number[]) => { const u = x[3] - x[0], v = x[4] - x[1], w = x[5] - x[2]; return u < 0 ? 0 : u * v + v * w + w * u }, join = (x: number[], y: number[]) => x.map((v, i) => i < 3 ? Math.min(v, y[i]) : Math.max(v, y[i])), L: number[] = [], Lc: number[] = []; let acc = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], c = 0; for (let q = 0; q < B; q++) { acc = join(acc, bb[q]); c += cnt[q]; L.push(area(acc)); Lc.push(c) } acc = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; c = 0; let best = 1e18, at = -1; for (let q = B - 1; q > 0; q--) { acc = join(acc, bb[q]); c += cnt[q]; const cost = area(acc) * c + L[q - 1] * Lc[q - 1]; if (c && Lc[q - 1] && cost < best) { best = cost; at = q } }
      if (at > 0) { let i = s, j = e - 1; while (i <= j) { if (bin(ord[i]) < at) i++; else { const t = ord[i]; ord[i] = ord[j]; ord[j--] = t } } if (i > s && i < e) m = i } }
    nc[me] = 0; make(s, m); na[me] = make(m, e); return me }
  make(0, T)
  const E = new Float32Array(T * 9); for (let i = 0; i < T; i++) { const t = ord[i]; for (let k = 0; k < 3; k++) { const a = P[tri[t * 3] * 3 + k]; E[i * 9 + k] = a; E[i * 9 + 3 + k] = P[tri[t * 3 + 1] * 3 + k] - a; E[i * 9 + 6 + k] = P[tri[t * 3 + 2] * 3 + k] - a } }
  const st = new Int32Array(96); let hitT = -1, hitU = 0, hitV = 0
  /** Closest hit distance, or 1e9; with any = true stops at the first blocker. */
  const ray = (ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, far: number, any: boolean): number => { let sp = 0, best = far; hitT = -1; st[sp++] = 0; const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz
    while (sp) { const n = st[--sp], q = n * 6; let a = (nb[q] - ox) * ix, b = (nb[q + 3] - ox) * ix, t1 = a < b ? a : b, t2 = a < b ? b : a; a = (nb[q + 1] - oy) * iy; b = (nb[q + 4] - oy) * iy; t1 = Math.max(t1, a < b ? a : b); t2 = Math.min(t2, a < b ? b : a); a = (nb[q + 2] - oz) * iz; b = (nb[q + 5] - oz) * iz; t1 = Math.max(t1, a < b ? a : b); t2 = Math.min(t2, a < b ? b : a); if (t2 < 0 || t1 > t2 || t1 > best) continue
      if (!nc[n]) { if (dx >= 0) { st[sp++] = na[n]; st[sp++] = n + 1 } else { st[sp++] = n + 1; st[sp++] = na[n] } continue }
      for (let i = na[n], e = i + nc[n]; i < e; i++) { const j = i * 9, ex = E[j + 3], ey = E[j + 4], ez = E[j + 5], fx = E[j + 6], fy = E[j + 7], fz = E[j + 8], px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx, det = ex * px + ey * py + ez * pz; if (det > -1e-12 && det < 1e-12) continue; const inv = 1 / det, sx = ox - E[j], sy = oy - E[j + 1], sz = oz - E[j + 2], u = (sx * px + sy * py + sz * pz) * inv; if (u < 0 || u > 1) continue; const qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue; const t = (fx * qx + fy * qy + fz * qz) * inv; if (t > 1e-4 && t < best) { best = t; hitT = ord[i]; hitU = u; hitV = v; if (any) return t } } }
    return best }
  // ---- direct light ----
  const D = new Float32Array(N * 6), S = Math.max(4, Math.round(16 * Q)), eps = .004
  for (let i = 0; i < N; i++) { const nx = W[i * 3], ny = W[i * 3 + 1], nz = W[i * 3 + 2], x = P[i * 3] + nx * eps, y = P[i * 3 + 1] + ny * eps, z = P[i * 3 + 2] + nz * eps
    b.lights.forEach((l, li) => { const g = l.cool ? 3 : 0; let e = 0, dA = 1; const jx = hash(i * 7 + li), jy = hash(i * 13 + li + 5), n = l.u ? S : Math.max(4, S >> 1); let ln: number[] | null = null; if (l.u) { const u = l.u, v = l.v!; ln = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; dA = Math.hypot(ln[0], ln[1], ln[2]); ln = ln.map(q => q / dA) }
      for (let s = 0; s < n; s++) { let a = (s + .5) / n + jx, c = s * .618034 + jy; a -= Math.floor(a); c -= Math.floor(c); let lx, ly, lz; if (l.u) { lx = l.p[0] + l.u[0] * a + l.v![0] * c; ly = l.p[1] + l.u[1] * a + l.v![1] * c; lz = l.p[2] + l.u[2] * a + l.v![2] * c } else { const h = 2 * c - 1, r = Math.sqrt(1 - h * h) * l.r!, th = a * 6.2832; lx = l.p[0] + r * Math.cos(th); ly = l.p[1] + h * l.r!; lz = l.p[2] + r * Math.sin(th) }
        let dx = lx - x, dy = ly - y, dz = lz - z; const d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2); dx /= d; dy /= d; dz /= d; const cs = nx * dx + ny * dy + nz * dz; if (cs <= 0) continue; let k = cs / Math.max(d2, .01); if (ln) { const cl = -(ln[0] * dx + ln[1] * dy + ln[2] * dz); if (cl <= 0) continue; k = cs * cl * dA / Math.max(d2, .02) / 3.1416 } else k *= .32; if (k < 2e-4) continue; if (ray(x, y, z, dx, dy, dz, d - .01, true) >= d - .011) e += k }
      e /= n; for (let k = 0; k < 3; k++) D[i * 6 + g + k] += e * l.c[k] }) }
  // ---- light that arrives after bouncing ----
  const outdoors = zone === 'out', R = Math.max(12, Math.round((outdoors ? 72 : 112) * Q)), sky = [.30, .43, .86]
  // neighbours of each vertex, for one gentle smoothing pass
  const smooth = (F: Float32Array, ch: number) => { const sum = new Float32Array(N * ch), cnt = new Float32Array(N), add = (a: number, c: number) => { if (W[a * 3] * W[c * 3] + W[a * 3 + 1] * W[c * 3 + 1] + W[a * 3 + 2] * W[c * 3 + 2] < .7) return; cnt[a]++; for (let k = 0; k < ch; k++) sum[a * ch + k] += F[c * ch + k] }; for (let t = 0; t < all.length; t += 3) for (const [a, c] of [[0, 1], [1, 2], [2, 0]]) { add(all[t + a], all[t + c]); add(all[t + c], all[t + a]) } const g = new Float32Array(F); for (let i = 0; i < N; i++) if (cnt[i]) for (let k = 0; k < ch; k++) g[i * ch + k] = F[i * ch + k] * .4 + sum[i * ch + k] / cnt[i] * .6; return g }
  let I = new Float32Array(N * 6), prev = D
  for (let bounce = 0; bounce < 2; bounce++) { const G = new Float32Array(N * 6), rr = bounce ? Math.round(R * .6) : R
    for (let i = 0; i < N; i++) { const nx = W[i * 3], ny = W[i * 3 + 1], nz = W[i * 3 + 2], x = P[i * 3] + nx * eps, y = P[i * 3 + 1] + ny * eps, z = P[i * 3 + 2] + nz * eps, sgn = nz >= 0 ? 1 : -1, a = -1 / (sgn + nz), bb = nx * ny * a, tx = 1 + sgn * nx * nx * a, ty = sgn * bb, tz = -sgn * nx, ux = bb, uy = sgn + ny * ny * a, uz = -ny, j1 = hash(i * 3 + bounce), j2 = hash(i * 5 + 77 + bounce)
      for (let s = 0; s < rr; s++) { let q = (s + .5) / rr + j1, w = s * .618034 + j2; q -= Math.floor(q); w -= Math.floor(w); const r = Math.sqrt(q), th = w * 6.28318, c = Math.sqrt(1 - q), p1 = r * Math.cos(th), p2 = r * Math.sin(th), dx = tx * p1 + ux * p2 + nx * c, dy = ty * p1 + uy * p2 + ny * c, dz = tz * p1 + uz * p2 + nz * c; ray(x, y, z, dx, dy, dz, 60, false)
        if (hitT < 0) { if (!bounce) { if (outdoors) { const h = Math.max(0, dy); for (let k = 0; k < 3; k++) G[i * 6 + 3 + k] += sky[k] * (.55 + .75 * h) } else { G[i * 6] += .10; G[i * 6 + 1] += .06; G[i * 6 + 2] += .035 } } continue }
        const v0 = tri[hitT * 3], v1 = tri[hitT * 3 + 1], v2 = tri[hitT * 3 + 2], w0 = 1 - hitU - hitV; for (let k = 0; k < 6; k++) { const kk = k % 3; G[i * 6 + k] += (prev[v0 * 6 + k] * A[v0 * 3 + kk] * w0 + prev[v1 * 6 + k] * A[v1 * 3 + kk] * hitU + prev[v2 * 6 + k] * A[v2 * 3 + kk] * hitV) } }
      for (let k = 0; k < 6; k++) G[i * 6 + k] /= rr }
    const g = smooth(G, 6); for (let i = 0; i < g.length; i++) I[i] += g[i]; prev = g }
  const F = smooth(D, 6); for (let i = 0; i < F.length; i++) F[i] = F[i] * .75 + D[i] * .25 + I[i] * 1.15
  // ---- file: four planes of N bytes (warm r, g, b, cool brightness), square-root coded so shadows keep detail ----
  const by = new Uint8Array(N * 4), enc = (v: number, m: number) => Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, v / m)))); let hot = 0
  for (let i = 0; i < N; i++) { if (GL[i]) { by[i] = by[N + i] = by[2 * N + i] = by[3 * N + i] = 128; continue } for (let k = 0; k < 3; k++) { by[k * N + i] = enc(F[i * 6 + k], 4); if (F[i * 6 + k] > 4) hot++ } by[3 * N + i] = enc(F[i * 6 + 3] * .25 + F[i * 6 + 4] * .5 + F[i * 6 + 5] * .25, 4) }
  for (let p = 0; p < 4; p++) for (let i = N - 1; i > 0; i--) by[p * N + i] = (by[p * N + i] - by[p * N + i - 1]) & 255 // differences pack better
  const gz = gzipSync(by, { level: 9 }); writeFileSync(new URL(zone + '.bin', OUT), gz)
  console.log(zone, N, 'vertices', T, 'blocking triangles', Math.round(gz.length / 1024) + ' KB', Math.round((performance.now() - t0) / 1000) + ' s', hot, 'clipped')
}
