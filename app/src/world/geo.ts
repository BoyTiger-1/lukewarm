// A small modelling kit. The same code runs in the browser and in scripts/bake.ts, so the vertex order is always
// the same and the baked light can be shipped as a plain list of numbers.
export type V3 = [number, number, number]
export const KIND = { paint: 0, wood: 1, knit: 2, metal: 3, gloss: 4, glow: 5, snow: 6, water: 7, blanket: 8, fur: 9, tile: 10, planks: 11, plaster: 12, brick: 13, flame: 14 } as const
export type Kind = keyof typeof KIND
export interface Light { p: V3; u?: V3; v?: V3; r?: number; c: V3; cool?: boolean } // rectangle (u, v edges) or ball (r)
export interface Box { min: V3; max: V3 }
export class Part { pos: number[] = []; nor: number[] = []; col: number[] = []; uv: number[] = []; kind: number[] = []; id: number[] = []; idx: number[] = []; ghost: number[] = []; box: Box = { min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9] }; name: string; pivot: V3; constructor(name: string, pivot: V3) { this.name = name; this.pivot = pivot } get n() { return this.pos.length / 3 } }
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k]
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const len = (a: V3): number => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2])
export const norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
export const hash = (n: number): number => { let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b); x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296 }
export const vnoise = (x: number, y: number, z = 0): number => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t: number) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), h = (a: number, b: number, c: number) => hash((i + a) * 73856093 ^ (j + b) * 19349663 ^ (k + c) * 83492791); return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v), lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w) }
const rgb = (h: string): V3 => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as V3

type M = number[] // 3 rows of 4
const I: M = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]
const mm = (a: M, b: M): M => { const o: M = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o.push(a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0)); return o }
export interface Turn { rx?: number; ry?: number; rz?: number; s?: number | V3 }
export class Builder {
  parts = new Map<string, Part>(); lights: Light[] = []; glows: { p: V3; s: number; c: V3 }[] = []; boxes: Record<string, Box> = {}; cur: Part; m: M = I; color: V3 = [200, 200, 200]; kind = 0; id = 0; tagName = ''; ghosting = 0; step = .14; ids: string[]
  constructor(ids: string[]) { this.ids = ids; this.cur = this.part('') }
  private part(n: string, pivot: V3 = [0, 0, 0]) { let p = this.parts.get(n); if (!p) { p = new Part(n, pivot); this.parts.set(n, p) } return p }
  tf(p: V3): V3 { const m = this.m; return [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]] }
  td(p: V3): V3 { const m = this.m; return [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[4] * p[0] + m[5] * p[1] + m[6] * p[2], m[8] * p[0] + m[9] * p[1] + m[10] * p[2]] }
  at(x: number, y: number, z: number, fn: () => void, t: Turn = {}) {
    const old = this.m, { rx = 0, ry = 0, rz = 0, s = 1 } = t, k = typeof s === 'number' ? [s, s, s] : s, c = Math.cos, q = Math.sin
    this.m = mm(this.m, [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z]); if (ry) this.m = mm(this.m, [c(ry), 0, q(ry), 0, 0, 1, 0, 0, -q(ry), 0, c(ry), 0]); if (rx) this.m = mm(this.m, [1, 0, 0, 0, 0, c(rx), -q(rx), 0, 0, q(rx), c(rx), 0]); if (rz) this.m = mm(this.m, [c(rz), -q(rz), 0, 0, q(rz), c(rz), 0, 0, 0, 0, 1, 0]); if (s !== 1) this.m = mm(this.m, [k[0], 0, 0, 0, 0, k[1], 0, 0, 0, 0, k[2], 0])
    fn(); this.m = old; return this
  }
  /** Colour and surface for what follows. */
  c(hex: string, kind: Kind = 'paint') { this.color = rgb(hex); this.kind = KIND[kind]; return this }
  /** Everything inside belongs to one thing a person can touch; its bounding box becomes its hot spot. */
  tag(id: string, fn: () => void) { const o = this.id, t = this.tagName; this.id = Math.max(0, this.ids.indexOf(id)); this.tagName = id; fn(); this.id = o; this.tagName = t; return this }
  /** A separate mesh that can move, appear or vanish. It receives light but does not cast shadow in the bake unless solid. */
  piece(name: string, fn: () => void, solid = false) { const o = this.cur, g = this.ghosting; this.cur = this.part(name, this.tf([0, 0, 0])); if (!solid) this.ghosting = 1; fn(); this.cur = o; this.ghosting = g; return this }
  /** Lets light through in the bake: lamp shades, flames. */
  ghost(fn: () => void) { const g = this.ghosting; this.ghosting = 1; fn(); this.ghosting = g; return this }
  light(p: V3, c: V3, r = .06, halo = r * 9) { this.lights.push({ p: this.tf(p), r, c }); if (halo) this.halo(p, halo, [1, .66, .32]); return this }
  halo(p: V3, s: number, c: V3) { this.glows.push({ p: this.tf(p), s, c }); return this }
  panel(p: V3, u: V3, v: V3, c: V3, cool = false) { this.lights.push({ p: this.tf(p), u: this.td(u), v: this.td(v), c, cool }); return this }
  vert(p: V3, n: V3, u: number, v: number): number {
    const q = this.tf(p), k = this.cur, m = this.m, a: V3 = [m[0], m[4], m[8]], b: V3 = [m[1], m[5], m[9]], c: V3 = [m[2], m[6], m[10]] // cofactors, so normals survive uneven scaling
    const x = cross(b, c), y = cross(c, a), z = cross(a, b), w = norm([x[0] * n[0] + y[0] * n[1] + z[0] * n[2], x[1] * n[0] + y[1] * n[1] + z[1] * n[2], x[2] * n[0] + y[2] * n[1] + z[2] * n[2]])
    k.pos.push(...q); k.nor.push(...w); k.col.push(...this.color); k.uv.push(u, v); k.kind.push(this.kind); k.id.push(this.id)
    const g = (o: Box) => { for (let i = 0; i < 3; i++) { if (q[i] < o.min[i]) o.min[i] = q[i]; if (q[i] > o.max[i]) o.max[i] = q[i] } }; g(k.box)
    if (this.tagName) g(this.boxes[this.tagName] ??= { min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9] })
    return k.n - 1
  }
  quadIdx(a: number, b: number, c: number, d: number) { this.cur.idx.push(a, b, c, a, c, d); this.cur.ghost.push(this.ghosting, this.ghosting) }
  /** Any surface p(u, v), 0..1. Outward is du x dv. size gives metres along u and v for the pattern. */
  surf(f: (u: number, v: number) => V3, nu: number, nv: number, size: [number, number] = [1, 1], both = false) {
    const g = (flip: boolean) => { const base = this.cur.n, e = 1e-3
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, vv = Math.min(1 - 2 * e, Math.max(2 * e, v)), uu = Math.min(1, Math.max(0, u)), n = norm(cross(sub(f(uu + e, vv), f(uu - e, vv)), sub(f(uu, vv + e), f(uu, vv - e)))); this.vert(f(u, v), flip ? mul(n, -1) : n, u * size[0], v * size[1]) }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 2, d = a + nu + 1; if (flip) this.quadIdx(a, d, c, b); else this.quadIdx(a, b, c, d) } }
    g(false); if (both) g(true); return this
  }
  /** Flat panel from o along u and v, with rectangular openings given in metres [x, y, w, h]. */
  wall(o: V3, u: V3, v: V3, w: number, h: number, holes: [number, number, number, number][] = [], step = .075) {
    const cuts = (L: number, marks: number[]) => { const m = [...new Set([0, L, ...marks.filter(x => x > 0 && x < L)])].sort((a, b) => a - b), out: number[] = []; for (let i = 0; i < m.length - 1; i++) { const n = Math.max(1, Math.round((m[i + 1] - m[i]) / step)); for (let k = 0; k < n; k++) out.push(lerp(m[i], m[i + 1], k / n)) } out.push(L); return out }
    const xs = cuts(w, holes.flatMap(q => [q[0], q[0] + q[2]])), ys = cuts(h, holes.flatMap(q => [q[1], q[1] + q[3]])), n = norm(cross(u, v)), base = this.cur.n
    for (const y of ys) for (const x of xs) this.vert(add(o, add(mul(u, x), mul(v, y))), n, x, y)
    for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const x = (xs[i] + xs[i + 1]) / 2, y = (ys[j] + ys[j + 1]) / 2; if (holes.some(q => x > q[0] && x < q[0] + q[2] && y > q[1] && y < q[1] + q[3])) continue; const a = base + j * xs.length + i; this.quadIdx(a, a + 1, a + 1 + xs.length, a + xs.length) }
    return this
  }
  /** Box with soft corners, centred. */
  box(w: number, h: number, d: number, r = .02, step = this.step) {
    const H: V3 = [w / 2, h / 2, d / 2]; r = Math.min(r, H[0] * .98, H[1] * .98, H[2] * .98)
    const cut = (k: number) => { const a = H[k] - r, n = Math.max(1, Math.round(2 * a / step)), o = [-H[k], -H[k] + r * .4]; for (let i = 0; i <= n; i++) o.push(lerp(-a, a, i / n)); o.push(H[k] - r * .4, H[k]); return o }
    const face = (ax: number, bx: number, cx: number, s: number) => { const A = cut(ax), B = cut(bx), base = this.cur.n
      for (const y of B) for (const x of A) { const p: V3 = [0, 0, 0]; p[ax] = x; p[bx] = y; p[cx] = s * H[cx]; const q = p.map((t, i) => Math.max(-(H[i] - r), Math.min(H[i] - r, t))) as V3, n = norm(sub(p, q)); this.vert(add(q, mul(n, r)), n, ax === 1 ? y + H[bx] : x + H[ax], ax === 1 ? x + H[ax] : y + H[bx]) }
      for (let j = 0; j < B.length - 1; j++) for (let i = 0; i < A.length - 1; i++) { const a = base + j * A.length + i, b = a + 1, c = a + A.length + 1, e = a + A.length; if (s > 0) this.quadIdx(a, b, c, e); else this.quadIdx(a, e, c, b) } }
    face(0, 1, 2, 1); face(0, 1, 2, -1); face(1, 2, 0, 1); face(1, 2, 0, -1); face(2, 0, 1, 1); face(2, 0, 1, -1); return this
  }
  /** Turned on a lathe: profile of [radius, height] from bottom to top. */
  lathe(pr: [number, number][], seg = 20, arc = 1) {
    const T = Math.PI * 2 * arc, nrm = pr.slice(1).map((q, i) => { const dr = q[0] - pr[i][0], dy = q[1] - pr[i][1], l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l] as [number, number] }); let run = 0
    for (let i = 0; i < nrm.length; i++) { const [r0, y0] = pr[i], [r1, y1] = pr[i + 1], L = Math.hypot(r1 - r0, y1 - y0), n = Math.max(1, Math.round(L / this.step)), soft = (k: number) => k >= 0 && k < nrm.length && nrm[k][0] * nrm[i][0] + nrm[k][1] * nrm[i][1] > .6 ? [(nrm[k][0] + nrm[i][0]) / 2, (nrm[k][1] + nrm[i][1]) / 2] : nrm[i], a = soft(i - 1), b = soft(i + 1), base = this.cur.n
      for (let j = 0; j <= n; j++) for (let s = 0; s <= seg; s++) { const t = j / n, th = s / seg * T, r = lerp(r0, r1, t), nr = lerp(a[0], b[0], t), ny = lerp(a[1], b[1], t); this.vert([r * Math.sin(th), lerp(y0, y1, t), r * Math.cos(th)], [nr * Math.sin(th), ny, nr * Math.cos(th)], s / seg * T * Math.max(r0, r1), run + L * t) }
      for (let j = 0; j < n; j++) for (let s = 0; s < seg; s++) { const p = base + j * (seg + 1) + s; this.quadIdx(p, p + 1, p + seg + 2, p + seg + 1) } run += L }
    return this
  }
  cyl(r: number, h: number, seg = 18, bevel = Math.min(r, h) * .15) { return this.lathe([[0, 0], [r - bevel, 0], [r, bevel], [r, h - bevel], [r - bevel, h], [0, h]], seg) }
  ball(rx: number, ry = rx, rz = rx, nu = 20, nv = 12, bump?: (u: number, v: number) => number) { return this.surf((u, v) => { const th = u * Math.PI * 2, ph = (v - .5) * Math.PI, k = bump ? bump(u - Math.floor(u), v) : 1; return [rx * k * Math.cos(ph) * Math.sin(th), ry * k * Math.sin(ph), rz * k * Math.cos(ph) * Math.cos(th)] }, nu, nv, [rx * 6.28, ry * 3.14]) }
  /** A bent rod through the points, ends rounded. r may vary along it. */
  tube(pts: V3[], r: number | ((t: number) => number), seg = 10, per = 5) {
    const P = (t: number): V3 => { const n = pts.length - 1, x = Math.max(0, Math.min(n - 1e-6, t * n)), i = Math.floor(x), f = x - i, a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n, i + 2)]; return [0, 1, 2].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f)) as V3 }
    const R = typeof r === 'number' ? () => r : r, N = (pts.length - 1) * per, base = this.cur.n, tan = (t: number) => norm(sub(P(Math.min(1, t + .002)), P(Math.max(0, t - .002)))); let nx = norm(cross(tan(0), Math.abs(tan(0)[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), run = 0, last = P(0); const rings: { p: V3; r: number; tilt: number; T: V3; X: V3; Y: V3; v: number }[] = []
    for (let i = 0; i <= N; i++) { const t = i / N, p = P(t), T = tan(t); nx = norm(sub(nx, mul(T, nx[0] * T[0] + nx[1] * T[1] + nx[2] * T[2]))); run += len(sub(p, last)); last = p; const ring = { p, r: R(t), tilt: 0, T, X: nx, Y: cross(T, nx), v: run }
      if (!i) for (const a of [1.5, .8]) rings.push({ ...ring, p: add(p, mul(T, -Math.sin(a) * ring.r)), r: Math.cos(a) * ring.r, tilt: -a }); rings.push(ring); if (i === N) for (const a of [.8, 1.5]) rings.push({ ...ring, p: add(p, mul(T, Math.sin(a) * ring.r)), r: Math.cos(a) * ring.r, tilt: a }) }
    for (const g of rings) for (let s = 0; s <= seg; s++) { const th = s / seg * Math.PI * 2, d = add(mul(g.X, Math.cos(th)), mul(g.Y, Math.sin(th))); this.vert(add(g.p, mul(d, g.r)), norm(add(mul(d, Math.cos(g.tilt)), mul(g.T, Math.sin(g.tilt)))), s / seg * 6.28 * g.r, g.v) }
    for (let j = 0; j < rings.length - 1; j++) for (let s = 0; s < seg; s++) { const p = base + j * (seg + 1) + s; this.quadIdx(p, p + 1, p + seg + 2, p + seg + 1) }
    return this
  }
}
