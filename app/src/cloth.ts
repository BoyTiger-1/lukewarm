// The cloth: a WebGL knit where every stitch is one number. Give it a grid of temperatures, it dyes the stitches.
// Rows and columns mean something different in each scene; the shader only knows colour.
const FRAG = `precision highp float;
uniform vec2 res; uniform vec2 grid; uniform float edge; uniform float px; uniform sampler2D tex; uniform vec3 ground; uniform float sway; uniform float flat_;
float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fold(vec2 p){ return .55*sin(p.x*5.1+p.y*1.2+sway)+.3*sin(p.x*11.3-p.y*1.9+1.7-sway*.6)+.22*noise(p*vec2(6.,2.5)); }
void main(){
  vec2 uv = gl_FragCoord.xy / res; uv.y = 1. - uv.y;
  float asp = res.x / res.y;
  float top = edge + (1.-flat_)*(.010*sin(uv.x*9.+sway) + .006*sin(uv.x*23.+1.));
  float s = (uv.y - top) / (1. - edge);
  // soft shadow the cloth throws upward onto the ground
  if (s < 0.) { float sh = exp(s*26.)*.20; gl_FragColor = vec4(mix(ground, ground*.72, sh), 1.); return; }
  float k = mix(1., mix(.74, 1., flat_), clamp(s,0.,1.));              // nearer stitches are larger
  float x = (uv.x - .5) * k + .5;
  float v = (1.-edge) * (s - .13*(1.-flat_)*s*s) / asp;           // same units as x
  vec2 q = vec2(x, v);
  float f0 = fold(q), e = .004;
  vec2 fg = vec2(fold(q+vec2(e,0.))-f0, fold(q+vec2(0.,e))-f0)/e;
  q += fg * mix(.0009, .00015, flat_);       // flat cloth must stay lined up with its labels
  float cell = 1. / grid.x;                            // stitch width
  float rowH = mix(cell * .82, 1. / (asp * grid.y), flat_);  // laid flat, rows and days line up with their labels
  vec2 g = vec2(q.x / cell, q.y / rowH);
  float mx = abs(fract(g.x) - .5) * 2.;                // 0 at stitch centre, 1 at the sides
  float slant = g.y + mx * .92;                        // each leg climbs outward, so the row reads as a V
  float row = floor(slant), ph = fract(slant);
  float a = (mx - .5) * 2.;                            // across the strand
  float body = sqrt(max(0., 1. - a*a*.96));
  float ends = smoothstep(0., .22, ph) * (1. - smoothstep(.80, 1., ph));
  float h = body * mix(.55, 1., ends);
  vec2 id = vec2(floor(g.x), row);
  vec2 tc = (vec2(id.x, clamp(id.y, 0., grid.y-1.)) + .5) / grid;
  vec3 dye = texture2D(tex, tc).rgb;
  dye *= .94 + .12 * hash(id + 3.);                    // yarn is never one flat colour
  float side = sign(fract(g.x) - .5);
  float twist = sin((ph*6. + a*2.4*side) * 6.2831) * .5 + .5;
  float fuzz = noise(vec2(g.x*22., slant*16.));
  float light = .50 + .44*h + .10*twist*body + .13*(fuzz-.5) - .10*a*side;
  light *= 1. - clamp(fg.x*.055 + fg.y*.02, -.20, .34); // folds
  light *= mix(mix(.66, 1., flat_), 1., smoothstep(0., .018, s));       // rolled cast-on edge
  vec3 c = dye * light * 1.16;
  c = mix(c, dye*.33, (1.-smoothstep(.05,.34,h))*.8);   // gaps between strands
  gl_FragColor = vec4(c, 1.);
}`
const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }'

export type RGB = [number, number, number]
const hex = (h: string): RGB => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as RGB
export const DYE = { warm: ['#d2a294', '#b5533f', '#9e3426', '#7f251d'].map(hex), cold: ['#8fa1c0', '#4d6aa3', '#2d4784', '#1b2a5c'].map(hex), wool: hex('#c9c4c2') }
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const ramp = (r: RGB[], t: number): RGB => { const x = Math.max(0, Math.min(.9999, t)) * (r.length - 1), i = Math.floor(x); return mix(r[i], r[i + 1], x - i) }
/** Dye for a temperature, seen from a given cold line: madder above it, indigo below. The jump at the line is deliberate. */
export const dye = (temp: number, line: number): RGB => temp >= line ? ramp(DYE.warm, .12 + (temp - line) / 9) : ramp(DYE.cold, .18 + (line - temp) / 13)
export const css = (c: RGB): string => `rgb(${c.map(Math.round).join(' ')})`

export class Cloth {
  ok = false
  private gl: WebGLRenderingContext | null; private u: Record<string, WebGLUniformLocation | null> = {}
  private cols = 1; private rows = 1; private cur = new Float32Array(3); private from = new Float32Array(3); private to = new Float32Array(3); private bytes = new Uint8Array(4)
  private t0 = 0; private dur = 0; private edgeCur = .55; private edgeFrom = .55; private edgeTo = .55; private raf = 0; private dirty = true
  private calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  private el: HTMLCanvasElement; private ground: RGB; private ro: ResizeObserver; private flat: boolean; private fixed?: [number, number]
  constructor(el: HTMLCanvasElement, ground: string, flat = false, fixed?: [number, number]) {
    this.el = el; this.flat = flat; this.fixed = fixed; this.ground = hex(ground); this.gl = el.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false, powerPreference: 'low-power' })
    this.ro = new ResizeObserver(() => { this.dirty = true; this.kick() })
    const gl = this.gl; if (!gl) return
    const sh = (t: number, s: string) => { const o = gl.createShader(t)!; gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o }
    const p = gl.createProgram()!; gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return
    gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'p'), 2, gl.FLOAT, false, 0, 0)
    for (const n of ['res', 'grid', 'edge', 'px', 'tex', 'ground', 'sway', 'flat_']) this.u[n] = gl.getUniformLocation(p, n)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v)
    this.ok = true; this.ro.observe(el)
  }
  /** colour(col,row) for every stitch. ms = 0 paints at once; otherwise the new dye soaks down from the top edge. */
  paint(cols: number, rows: number, colour: (c: number, r: number) => RGB, ms = 0, edge = this.edgeTo) {
    if (cols !== this.cols || rows !== this.rows) { const n = new Float32Array(cols * rows * 3); if (this.cur.length > 3) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const s = (Math.min(this.rows - 1, r) * this.cols + Math.floor(c / cols * this.cols)) * 3, d = (r * cols + c) * 3; n[d] = this.cur[s]; n[d + 1] = this.cur[s + 1]; n[d + 2] = this.cur[s + 2] }
      this.cur = n; this.cols = cols; this.rows = rows; this.bytes = new Uint8Array(cols * rows * 4).fill(255); this.to = new Float32Array(n.length) }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const v = colour(c, r), d = (r * cols + c) * 3; this.to[d] = v[0]; this.to[d + 1] = v[1]; this.to[d + 2] = v[2] }
    this.from = this.cur.slice(); this.edgeFrom = this.edgeCur; this.edgeTo = edge; this.t0 = performance.now(); this.dur = this.calm ? 0 : ms; this.dirty = true; this.kick()
  }
  /** Paints and reads back in one go, before the browser may drop the buffer. */
  snapshot(w: number, h: number, cols: number, rows: number, colour: (c: number, r: number) => RGB): string { this.fixed = [w, h]; this.paint(cols, rows, colour, 0, 0); cancelAnimationFrame(this.raf); this.frame(performance.now()); return this.el.toDataURL('image/jpeg', .86) }
  /** Without WebGL: plain colored cells, same grid, same meaning. */
  private plain() { const x = this.el.getContext('2d'); if (!x) return; this.el.width = this.cols; this.el.height = this.rows; const d = x.createImageData(this.cols, this.rows); for (let i = 0; i < this.cols * this.rows; i++) { for (let j = 0; j < 3; j++) d.data[i * 4 + j] = this.to[i * 3 + j]; d.data[i * 4 + 3] = 255 } x.putImageData(d, 0, 0); this.el.style.imageRendering = 'pixelated' }
  private kick() { if (!this.gl && this.flat) { this.plain(); return } if (!this.raf && this.ok) this.raf = requestAnimationFrame(this.frame) }
  private frame = (now: number) => {
    this.raf = 0; const gl = this.gl!, k = this.dur ? Math.min(1, (now - this.t0) / this.dur) : 1, ez = (x: number) => 1 - (1 - x) ** 3
    for (let r = 0; r < this.rows; r++) { const lag = .55 * r / this.rows, w = ez(Math.max(0, Math.min(1, (k - lag) / .45))); for (let i = r * this.cols; i < (r + 1) * this.cols; i++) for (let j = 0; j < 3; j++) { const v = this.from[i * 3 + j] + (this.to[i * 3 + j] - this.from[i * 3 + j]) * w; this.cur[i * 3 + j] = v; this.bytes[i * 4 + j] = v } }
    this.edgeCur = this.edgeFrom + (this.edgeTo - this.edgeFrom) * ez(k)
    const dpr = Math.min(2, devicePixelRatio || 1), W = this.fixed?.[0] ?? Math.round(this.el.clientWidth * dpr), H = this.fixed?.[1] ?? Math.round(this.el.clientHeight * dpr); if (!W || !H) return
    if (this.el.width !== W || this.el.height !== H) { this.el.width = W; this.el.height = H }
    gl.viewport(0, 0, W, H); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.cols, this.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.bytes)
    gl.uniform2f(this.u.res, W, H); gl.uniform2f(this.u.grid, this.cols, this.rows); gl.uniform1f(this.u.edge, this.edgeCur); gl.uniform1i(this.u.tex, 0); gl.uniform1f(this.u.sway, .6); gl.uniform1f(this.u.flat_, this.flat ? 1 : 0)
    gl.uniform3f(this.u.ground, this.ground[0] / 255, this.ground[1] / 255, this.ground[2] / 255); gl.drawArrays(gl.TRIANGLES, 0, 3); this.dirty = false
    if (k < 1) this.kick()
  }
  destroy() { cancelAnimationFrame(this.raf); this.ro.disconnect(); this.gl?.getExtension('WEBGL_lose_context')?.loseContext() }
}
