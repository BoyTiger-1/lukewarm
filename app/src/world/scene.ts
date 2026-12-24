// Draws the house. The light was worked out beforehand (scripts/bake.ts); here we add frost, steam, snow and the camera.
import * as THREE from 'three'
import { build, IDS, X, ZONES, type Zone } from './rooms.ts'
import type { Box, Builder } from './geo.ts'

export type View = 'porch' | Zone
interface Cam { p: [number, number, number]; t: [number, number, number]; fov: number; pan: number }
const mid = (z: keyof typeof X) => (X[z][0] + X[z][1]) / 2
export const CAMS: Record<View, Cam> = {
  porch: { p: [-2.5, .78, -10.9], t: [.0, 1.42, -2.3], fov: 42, pan: .4 },
  out: { p: [.55, 1.95, -2.75], t: [.75, .35, -11], fov: 56, pan: .55 },
  hall: { p: [.25, 1.42, 2.55], t: [-.08, 1.2, -2.2], fov: 50, pan: .4 },
  living: { p: [mid('living') - .25, 1.5, 3.05], t: [mid('living') + .12, 1.08, -2.2], fov: 50, pan: .62 },
  kitchen: { p: [mid('kitchen') - .35, 1.52, 2.9], t: [mid('kitchen') + .15, 1.12, -2.2], fov: 50, pan: .6 },
  bath: { p: [mid('bath') - .1, 1.48, 2.5], t: [mid('bath') + .05, 1.12, -2.2], fov: 50, pan: .45 },
}
/** Where a person walks between neighbouring rooms: the front door, then doorways. */
const LINE: Zone[] = ['out', 'hall', 'living', 'kitchen', 'bath'], DOOR: [number, number][] = [[0, -2.3], [1.97, -1.25], [8.12, -.6], [13.87, -.6]]
const VERT = `
attribute vec3 aCol; attribute vec4 aLight; attribute vec2 aKind; uniform float uTime; uniform float uCalm;
varying vec3 vP; varying vec3 vN; varying vec3 vC; varying vec4 vL; varying vec2 vUv; varying float vKind; flat varying int vId;
void main(){ vec3 p = position; vUv = uv; vKind = aKind.x; vId = int(aKind.y + .5);
  if (vKind > 13.5) { float h = uv.y; p.x += (sin(uTime*7.+p.z*30.+h*6.)*.035 + sin(uTime*11.3+p.z*17.)*.02)*h*uCalm; p.y += sin(uTime*9.+p.x*20.)*.03*h*uCalm; }
  vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vC = pow(aCol, vec3(2.2)); vL = aLight * aLight * 4.; gl_Position = projectionMatrix * viewMatrix * w; }`
const NOISE = `float hs(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x), mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x), f.y); }
float tri(vec3 p, vec3 n){ vec3 a = abs(n); a /= a.x+a.y+a.z; return ns(p.yz)*a.x + ns(p.xz)*a.y + ns(p.xy)*a.z; }`
const FRAG = `precision highp float;
uniform float uTime, uWarm, uCool, uCalm; uniform float uF[${IDS.length}]; uniform float uH[${IDS.length}]; uniform vec4 uTouch; uniform sampler2D uBl; uniform vec3 uHaze;
varying vec3 vP; varying vec3 vN; varying vec3 vC; varying vec4 vL; varying vec2 vUv; varying float vKind; flat varying int vId;
${NOISE}
float knit(vec2 uv, float w, out vec2 id){ vec2 g = uv / vec2(w, w*.82); float mx = abs(fract(g.x)-.5)*2., sl = g.y + mx*.9; id = vec2(floor(g.x), floor(sl)); float ph = fract(sl), a = (mx-.5)*2.; float body = sqrt(max(0., 1.-a*a*.95)); return body * (.55+.45*smoothstep(0.,.25,ph)*(1.-smoothstep(.78,1.,ph))); }
float crack(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++){ vec2 g = vec2(x,y), o = vec2(hs(i+g), hs(i+g+7.7)); float d = length(g+o-f); if (d<a){ b=a; a=d; } else if (d<b) b=d; } return b-a; }
void main(){
  int k = int(vKind + .5); vec3 N = normalize(vN), V = normalize(cameraPosition - vP), C = vC; float gloss = 0., dist = length(cameraPosition - vP);
  if (k == 5) { gl_FragColor = vec4(pow(C, vec3(.4545)) * (1. + .04*sin(uTime*6.+vP.x*9.)*uCalm), 1.); return; }
  if (k == 14) { float h = vUv.y, c = abs(vUv.x-.5)*2.; vec3 f = mix(vec3(1.,.93,.55), vec3(1.,.5,.12), smoothstep(.0,.75,h+c*.5)); f = mix(f, vec3(.85,.2,.06), smoothstep(.55,1.1,h+c*.35)); if (h + c*c*.6 + .16*ns(vec2(vUv.x*7.+vP.z*9., h*5.-uTime*2.6*uCalm)) > 1.02) discard; gl_FragColor = vec4(f, 1.); return; }
  float px = fwidth(vUv.x) + fwidth(vUv.y);
  // gouache: every surface keeps a little of the brush
  vec3 an = abs(N); vec2 q = an.y > .6 ? vP.xz : an.x > .6 ? vP.zy : vP.xy; float br = ns(q*vec2(9., 2.6)+3.1)*.6 + ns(q*vec2(34., 7.))*.4 - .5, fine = tri(vP*70., N) - .5;
  C *= 1. + br*.20 + fine*.07; C = mix(C, C*vec3(1.08,.98,.90), br+.5);
  if (k == 1) { float g = ns(vec2(vUv.x*3., vUv.y*46.)+vP.zz*2.)*.6 + ns(vec2(vUv.x*12., vUv.y*140.))*.4; C *= .82 + .34*g; gloss = .10; }
  else if (k == 2) { float w = vUv.x > 0. ? .021 : .021; float sz = dist < 1.6 ? .0085 : .017; vec2 id; float h = knit(vUv, sz, id), f = 1.-smoothstep(.25, .7, px/sz); C *= mix(.94, (.52 + .62*h)*(.93+.14*hs(id)), f); C *= .94 + .12*ns(vUv*30.); }
  else if (k == 8) { vec3 t = pow(texture2D(uBl, vUv).rgb, vec3(2.2)); vec2 id; float h = knit(vUv*vec2(.62,2.42), .0105, id), f = 1.-smoothstep(.25,.7,(px*1.)/.0105); C = t * mix(.94, (.5+.66*h)*(.93+.14*hs(id)), f); }
  else if (k == 9) { float g = ns(vUv*vec2(160., 60.))*.5 + tri(vP*vec3(95.,60.,95.), N)*.5; C *= .70 + .62*g; }
  else if (k == 10) { float s = .125; vec2 g = vUv/s, f = abs(fract(g)-.5); float line = smoothstep(.5-.035-px/s, .5-.02, max(f.x,f.y)); vec2 id = floor(g); C *= .86 + .28*hs(id+3.); C = mix(C, C*.55+.03, line*.8); gloss = .28*(1.-line); N = normalize(N + (vec3(hs(id), hs(id+1.7), hs(id+4.1))-.5)*.10); }
  else if (k == 11) { float s = .15; float r = vUv.y/s, id = floor(r), f = fract(r); C *= .80 + .36*hs(vec2(id, floor(vUv.x/1.3 + hs(vec2(id,2.))*3.))); C *= .86+.28*ns(vec2(vUv.x*4., vUv.y*60.)); float line = 1.-smoothstep(.0, .05+px/s, min(f,1.-f)); C *= 1.-.45*line; gloss = .13; }
  else if (k == 12) { C *= .90 + .22*ns(q*vec2(1.7,3.4)) ; }
  else if (k == 13) { vec2 g = vUv/vec2(.21,.075); g.x += mod(floor(g.y),2.)*.5; vec2 id = floor(g), f = fract(g); float e = min(min(f.x,1.-f.x)*2.8, min(f.y,1.-f.y)); C *= .72+.52*hs(id); C = mix(vec3(.55,.36,.25), C, smoothstep(.05,.14+px*3.,e)); }
  else if (k == 6) { C = vec3(.86,.90,.97)*(.97+.06*br); }
  else if (k == 7) { C = mix(C, vec3(1.), .25+.5*ns(vec2(vUv.x*180., vUv.y*14.-uTime*5.*uCalm))); gloss = .5; }
  else if (k == 4) gloss = .5;
  vec3 warm = vL.rgb*uWarm, cool = vL.a*vec3(.50,.72,1.42)*uCool; float hearth = exp(-dot(vP-vec3(5.6,.4,-1.7), vP-vec3(5.6,.4,-1.7))*.35); warm *= 1. + hearth*uCalm*(.10*sin(uTime*8.3)+.07*sin(uTime*13.7+1.));
  vec3 L = warm + cool, col = C*L; vec3 R = reflect(-V, N); float fr = pow(1.-max(0.,dot(N,V)), 4.);
  if (k == 3) { float e = smoothstep(-.35,.9,R.y)*.8 + .5*smoothstep(.72,.95,sin(R.x*5.+R.y*3.+1.)) ; col = C*(L*.45 + (warm*1.1+cool*1.3+.05)*e*1.7) + L*fr*.4; }
  else if (gloss > 0.) { vec3 H1 = normalize(vec3(.35,.85,.55)), H2 = normalize(vec3(-.5,.35,.75)); float s = pow(max(0.,dot(R,H1)), 38.)*1.3 + pow(max(0.,dot(R,H2)), 16.)*.35; col += (warm*1.0+cool*.8)*gloss*(s+fr*.55); }
  else if (k == 2 || k == 9 || k == 8) col += C*L*fr*.8; // fuzz catches the light
  // cold you can see
  float F = uF[vId]; if (F > .001) { vec2 u = an.y > .6 ? vP.xz : an.x > .6 ? vP.zy : vP.xy; float s = dist < 1.8 ? 75. : 42.; float cr = crack(u*s + ns(u*s*.7)*1.2), n = ns(u*13.)*.55 + ns(u*37.)*.45; float m = smoothstep(1.02-F*1.05, 1.22-F*.95, n + .30*smoothstep(.25,.0,cr) + .22*fr + .12); float lum = dot(L, vec3(.33))*.8 + .42;
    vec3 ice = mix(vec3(.30,.55,.98), vec3(.86,.96,1.12), .42+.58*smoothstep(.22,.02,cr)+.2*fine) * lum; col = mix(col, ice, m*.90); col += vec3(.10,.30,.85)*F*(fr*1.5+.10); col += vec3(.8,.9,1.)*step(.985, hs(floor(u*260.)))*m*(.4+.6*sin(uTime*2.+hs(floor(u*260.)+3.)*40.)*uCalm); }
  float Hv = uH[vId]; col += (C*.35+.05)*vec3(1.1,.9,.6)*Hv*(.6+fr*1.6);
  if (uTouch.w > 0.) { float d = distance(vP, uTouch.xyz), r = .02 + .05*uTouch.w; col += vec3(1.3,.42,.10)*exp(-d*d/(r*r))*.9*(vId > 0 ? 1. : .25); }
  if (vP.z < -2.45) { float h = 1.-exp(-max(0.,dist-7.)*.028); col = mix(col, uHaze, h*.85); }
  col = 1.-exp(-col*1.55); col = mix(vec3(dot(col,vec3(.3,.5,.2))), col, 1.02); col = max(col, 0.);
  gl_FragColor = vec4(pow(col, vec3(.4545)), 1.); }`

const ease = (t: number) => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
export interface Anchor { id: string; x: number; y: number; on: boolean; near: number }
export class World {
  ok = true; view: View = 'porch'; moving = false; onFrame: (() => void) | null = null
  private r!: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(50, 1, .05, 90); private mat!: THREE.ShaderMaterial; private el: HTMLCanvasElement
  private built = new Map<Zone, Builder>(); private meshes = new Map<string, THREE.Mesh>(); private show = new Map<string, { on: boolean; k: number }>(); private boxes = new Map<string, Box>(); private dust: THREE.Points | null = null; private snow!: THREE.Points; private bl: THREE.DataTexture | THREE.CanvasTexture
  private pos = new THREE.Vector3(...CAMS.porch.p); private tgt = new THREE.Vector3(...CAMS.porch.t); private fov = CAMS.porch.fov; private yaw = 0; private yawTo = 0; private shift = 0; private shiftTo = 0; private lift = 0; private liftTo = 0; private path: { pts: THREE.Vector3[]; looks: THREE.Vector3[]; f0: number; f1: number; t: number; ms: number } | null = null
  private raf = 0; private last = 0; private lastDraw = 0; private frost = new Float32Array(IDS.length); private frostTo = new Float32Array(IDS.length); private hover = new Float32Array(IDS.length); private hoverId = 0; private doorTo = 0; private door = 0; private calm = matchMedia('(prefers-reduced-motion: reduce)').matches; private dirty = 3; private slow = 0; private dpr = Math.min(2, devicePixelRatio || 1); private dead = false; private focusId: string | null = null; private loads = new Map<Zone, Promise<void>>()
  constructor(el: HTMLCanvasElement) {
    this.el = el; this.bl = new THREE.DataTexture(new Uint8Array([190, 80, 60, 255]), 1, 1); this.bl.needsUpdate = true
    const gl = el.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' }); if (!gl) { this.ok = false; return }
    try { this.r = new THREE.WebGLRenderer({ canvas: el, context: gl, antialias: true }) } catch { this.ok = false; return }
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace
    this.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uTime: { value: 0 }, uWarm: { value: 1 }, uCool: { value: 1 }, uCalm: { value: this.calm ? 0 : 1 }, uF: { value: this.frost }, uH: { value: this.hover }, uTouch: { value: new THREE.Vector4(0, 0, 0, 0) }, uBl: { value: this.bl }, uHaze: { value: new THREE.Color(.42, .36, .62) } } })
    this.sky(); this.flakes(); new ResizeObserver(() => this.size()).observe(el); this.size(); el.addEventListener('webglcontextlost', e => { e.preventDefault(); this.ok = false }); document.addEventListener('visibilitychange', () => this.kick())
  }
  /** Rooms arrive one at a time, the one being looked at first. */
  load(z: Zone): Promise<void> { let p = this.loads.get(z); if (!p) { p = this.bring(z); this.loads.set(z, p) } return p }
  async loadAll(first: Zone) { await this.load(first); for (const z of ZONES) { await new Promise(r => setTimeout(r, 30)); await this.load(z) } }
  private async bring(z: Zone) {
    if (!this.ok) return
    const [light] = await Promise.all([fetch(new URL(`light/${z}.bin`, document.baseURI)).then(r => { if (!r.ok) throw new Error('light ' + r.status); return r.arrayBuffer() }).then(b => unpackLight(b)).catch(() => null)]), b = build(z); this.built.set(z, b); let o = 0; const N = [...b.parts.values()].reduce((s, p) => s + p.n, 0)
    for (const p of b.parts.values()) { const n = p.n; if (!n) continue; const g = new THREE.BufferGeometry(), pos = new Float32Array(p.pos), L = new Uint8Array(n * 4), K = new Float32Array(n * 2), nor = new Int8Array(n * 4); if (p.name) for (let i = 0; i < n * 3; i++) pos[i] -= p.pivot[i % 3]
      for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) L[i * 4 + k] = light ? light[k * N + o + i] : 110; K[i * 2] = p.kind[i]; K[i * 2 + 1] = p.id[i]; for (let k = 0; k < 3; k++) nor[i * 4 + k] = Math.round(p.nor[i * 3 + k] * 127) }
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.uv), 2)); g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(p.col), 3, true)); g.setAttribute('aLight', new THREE.BufferAttribute(L, 4, true)); g.setAttribute('aKind', new THREE.BufferAttribute(K, 2)); g.setIndex(p.idx)
      const m = new THREE.Mesh(g, this.mat); if (p.name) { m.position.set(...p.pivot); this.meshes.set(p.name, m); const s = this.show.get(p.name); if (!['door', 'dog'].includes(p.name)) { m.visible = !!s?.on; m.scale.setScalar(s?.on ? 1 : .001) } }
      this.scene.add(m); o += n; p.pos = p.nor = p.col = p.uv = p.kind = p.id = p.idx = p.ghost = [] }
    for (const [k, v] of Object.entries(b.boxes)) this.boxes.set(k.startsWith('own') ? k + '-' + z : k, v)
    this.halos(b); this.dustUp(); this.kick()
  }
  private halos(b: Builder) { if (!b.glows.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.glows.flatMap(q => q.p), 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(b.glows.map(q => q.s), 1)); g.setAttribute('c', new THREE.Float32BufferAttribute(b.glows.flatMap(q => q.c), 3)); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uH: this.px }, vertexShader: 'attribute float s; attribute vec3 c; uniform float uH; varying vec3 k; void main(){ vec4 v = modelViewMatrix*vec4(position,1.); v.xyz *= 1. - min(.25, s*.35)/max(.6,-v.z); gl_Position = projectionMatrix*v; gl_PointSize = min(700., s*projectionMatrix[1][1]*uH/-v.z); k = c*min(1., (-v.z-.3)*.8); }', fragmentShader: 'varying vec3 k; void main(){ float d = length(gl_PointCoord-.5)*2., a = max(0., 1.-d); gl_FragColor = vec4(k*(a*a*a*.55 + a*.06), 1.); }' }), q = new THREE.Points(g, m); q.frustumCulled = false; q.renderOrder = 3; this.scene.add(q) }
  private px = { value: 900 }
  private sky() {
    const g = new THREE.SphereGeometry(70, 32, 20), m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: `varying vec3 d; ${NOISE} void main(){ vec3 n = normalize(d); float h = n.y; vec3 c = mix(vec3(.98,.62,.48), vec3(.72,.48,.66), smoothstep(.0,.13,h)); c = mix(c, vec3(.34,.36,.66), smoothstep(.10,.34,h)); c = mix(c, vec3(.12,.16,.38), smoothstep(.3,.85,h)); vec2 cl = vec2(n.x - n.z*.4, n.x*.3 + n.z); float w = ns(vec2(cl.x*5., h*26.+cl.y*2.))*.6+ns(vec2(cl.x*13., h*60.+cl.y*3.))*.4; c = mix(c, vec3(1.,.74,.62), smoothstep(.55,.9,w)*.35*smoothstep(.42,.08,h)); vec2 s = (abs(n.z) > abs(n.x) ? vec2(n.x/n.z, h) : vec2(n.z/n.x+7., h))*62.; float st = step(.985, hs(floor(s)))*smoothstep(.4,.05,length(fract(s)-.5))*smoothstep(.28,.6,h); gl_FragColor = vec4(c+st*.8, 1.); }` }), k = new THREE.Mesh(g, m); k.renderOrder = -1; k.position.set(3, -1, -8); this.scene.add(k)
  }
  private flakes() {
    const n = 1500, p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = -11 + Math.random() * 34; p[i * 3 + 1] = Math.random() * 7; p[i * 3 + 2] = -19 + Math.random() * 15.6; s[i] = Math.random() }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1))
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: this.mat.uniforms.uTime, uPx: { value: 1 } }, vertexShader: 'attribute float s; uniform float uTime, uPx; varying float a; void main(){ vec3 p = position; p.y = mod(p.y - uTime*(.28+.35*s), 7.) - .6; p.x += sin(uTime*.6+s*40.)*.25; if (p.z > -4.05 && p.y < 3.1) p.z = -4.05 - s; vec4 v = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*v; gl_PointSize = min(9.*uPx, (10.+16.*s)*uPx/-v.z); a = .55+.4*s; }', fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(.95,.97,1., a*smoothstep(.5,.15,d)); }' }); this.snow = new THREE.Points(g, m); this.snow.frustumCulled = false; this.scene.add(this.snow)
  }
  /** Cold air sinking off frosty things, steam rising off warm ones. */
  private steamIds: string[] = ['kettle']
  private dustUp() {
    if (!this.ok) return; if (this.dust) { this.scene.remove(this.dust); this.dust.geometry.dispose() } const P: number[] = [], S: number[] = [], D: number[] = [], put = (b: Box, n: number, dir: number) => { for (let i = 0; i < n; i++) { P.push(b.min[0] + Math.random() * (b.max[0] - b.min[0]), dir > 0 ? b.max[1] : b.min[1] + Math.random() * (b.max[1] - b.min[1]), b.max[2] + .02 + Math.random() * .03); S.push(Math.random()); D.push(dir) } }
    for (let i = 1; i < IDS.length; i++) { const b = this.boxes.get(IDS[i]); if (b && this.frostTo[i] > .15) put(b, Math.round(6 + 10 * this.frostTo[i]), -1) } for (const id of this.steamIds) { const b = this.boxes.get(id); if (b) put({ min: [b.min[0] + (b.max[0] - b.min[0]) * .35, 0, 0], max: [b.max[0] - (b.max[0] - b.min[0]) * .3, b.max[1] - .06, (b.min[2] + b.max[2]) / 2] }, 16, 1) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(S, 1)); g.setAttribute('d', new THREE.Float32BufferAttribute(D, 1))
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: this.mat.uniforms.uTime, uPx: { value: this.dpr * this.el.clientHeight / 900 } }, vertexShader: 'attribute float s, d; uniform float uTime, uPx; varying float a, w; void main(){ float t = fract(uTime*(d>0.?.32:.16)+s); vec3 p = position; p.y += d*t*(d>0.?.34:.22); p.x += sin(t*5.+s*30.)*.02*(1.+t); p.z += t*.05; vec4 v = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*v; gl_PointSize = min(150., (d>0.?120.:90.)*(.4+t)*uPx/-v.z); a = sin(t*3.1416)*(d>0.?.20:.13); w = d; }', fragmentShader: 'varying float a, w; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(w>0.?vec3(1.,.95,.88):vec3(.72,.88,1.), a*smoothstep(.5,.0,d)); }' }); this.dust = new THREE.Points(g, m); this.dust.frustumCulled = false; if (!this.calm) this.scene.add(this.dust)
  }
  private size() { if (!this.ok) return; const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); (this.snow.material as THREE.ShaderMaterial).uniforms.uPx.value = this.dpr * h / 900; this.px.value = h * this.dpr; this.cam.aspect = w / h; this.kick() }
  /** What the numbers say, on the things themselves. frost 0..1 by id; pieces that should be there. */
  state(frost: Record<string, number>, pieces: Record<string, boolean>, steam: string[]) {
    IDS.forEach((id, i) => { this.frostTo[i] = frost[id] ?? 0; if (this.calm) this.frost[i] = this.frostTo[i] }); for (const n of new Set([...this.show.keys(), ...Object.keys(pieces)])) { const on = !!pieces[n], s = this.show.get(n); if (s) s.on = on; else this.show.set(n, { on, k: this.calm && on ? 1 : 0 }) } this.steamIds = ['kettle', ...steam]; this.dustUp(); this.kick(2500)
  }
  blanket(img: HTMLCanvasElement) { if (!this.ok) return; const t = new THREE.CanvasTexture(img); t.colorSpace = THREE.NoColorSpace; t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; this.bl.dispose(); this.bl = t; this.mat.uniforms.uBl.value = t; this.kick() }
  setHover(id: string | null) { this.hoverId = id ? Math.max(0, IDS.indexOf(id.replace(/^(own\d).*/, '$1'))) : 0; this.kick(600) }
  touch(id: string | null, k = 0) { const u = this.mat?.uniforms.uTouch.value as THREE.Vector4 | undefined; if (!u) return; const b = id ? this.boxes.get(id) : null; if (b) u.set((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, id === 'mailbox' || id === 'car-door' ? b.max[2] : (b.min[2] + 2 * b.max[2]) / 3, Math.max(.01, k)); else u.w = 0; this.kick(200) }
  has(id: string) { return this.boxes.has(id) }
  /** Part of the canvas hidden by a sheet: sx is the share of width covered on the right, sy the share of height covered at the bottom. */
  cover(sx: number, sy: number) { this.shiftTo = sx; this.liftTo = sy; if (this.calm) { this.shift = sx; this.lift = sy } this.kick(900) }
  look(d: number) { this.yawTo = Math.max(-CAMS[this.view].pan, Math.min(CAMS[this.view].pan, this.yawTo + d)); if (this.calm) this.yaw = this.yawTo; this.kick(900) }
  get yawNow() { return this.yawTo }
  private room(v: View): number { return v === 'porch' ? 0 : LINE.indexOf(v) }
  /** Walk to a room, or up to one thing in it. */
  go(v: View, focus: string | null = null, instant = false) {
    if (v === this.view && focus === this.focusId && !instant && !this.path) { return } const from = this.view, c = CAMS[v], b = focus ? this.boxes.get(focus) : null; let p = new THREE.Vector3(...c.p), t = new THREE.Vector3(...c.t), fov = c.fov; this.focusId = b ? focus : null
    if (b) { const m = new THREE.Vector3((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2), s = Math.max(b.max[0] - b.min[0], b.max[1] - b.min[1], (b.max[2] - b.min[2]) * .7), d = Math.min(3.4, Math.max(.62, s * 2.1 + .3)), dir = p.clone().sub(m).normalize(); dir.y = Math.max(.12, dir.y * .7 + .1); if (v !== 'out') dir.x *= .75; if (focus === 'notebook') dir.set(.12, 1.25, .55); p = m.clone().add(dir.normalize().multiplyScalar(d)); t = m; fov = 42 }
    this.yawTo = 0; const a = this.room(from), z = this.room(v), pts = [this.pos.clone()], looks = [this.tgt.clone()]
    if (a !== z) { const step = z > a ? 1 : -1; for (let i = a; i !== z; i += step) { const k = step > 0 ? i : i - 1, [dx, dz] = DOOR[k]; if (k === 0) { const inn = new THREE.Vector3(.05, 1.5, -1.0), thr = new THREE.Vector3(0, 1.45, -2.35), o = new THREE.Vector3(-.1, 1.4, -4.2); if (step > 0) { if (from !== 'out' || i !== a) pts.push(o); pts.push(thr, inn); looks.push(...(from !== 'out' ? [new THREE.Vector3(0, 1.4, 0)] : []), new THREE.Vector3(0, 1.4, 1), new THREE.Vector3(2.2, 1.3, -.9)) } else { pts.push(inn, thr); looks.push(new THREE.Vector3(0, 1.4, -4), new THREE.Vector3(.2, 1.2, -8)); if (v === 'porch') { pts.push(o); looks.push(new THREE.Vector3(-1.5, 1.2, -9)) } } } else { pts.push(new THREE.Vector3(dx - step * .55, 1.5, dz + .25), new THREE.Vector3(dx + step * .55, 1.5, dz + .25)); looks.push(new THREE.Vector3(dx + step * 1.6, 1.35, dz + .1), new THREE.Vector3(dx + step * 3, 1.25, dz - .3)) } } if (Math.min(a, z) === 0) this.doorTo = 1 } else if (from !== v) { pts.push(new THREE.Vector3(-1.2, 1.7, -5)); looks.push(new THREE.Vector3(4, 1.2, -8)) }
    pts.push(p); looks.push(t); this.view = v
    if (instant || this.calm || !this.ok) { this.pos.copy(p); this.tgt.copy(t); this.fov = fov; this.path = null; this.moving = false; this.yaw = 0; this.doorTo = 0; this.door = 0 } else { this.path = { pts, looks, f0: this.fov, f1: fov, t: 0, ms: a === z ? (from === v ? 950 : 1500) : Math.min(3800, 1500 + 750 * Math.abs(z - a)) }; this.moving = true }
    this.kick(4500)
  }
  private until = 0
  kick(ms = 500) { this.until = Math.max(this.until, performance.now() + ms); this.dirty = Math.max(this.dirty, 2); if (!this.raf && this.ok && !this.dead) this.raf = requestAnimationFrame(this.frame) }
  private curve(p: THREE.Vector3[], t: number) { return p.length < 3 ? p[0].clone().lerp(p[p.length - 1], t) : new THREE.CatmullRomCurve3(p, false, 'centripetal').getPoint(t) }
  private frame = (now: number) => {
    this.raf = 0; if (this.dead || !this.ok) return; const hidden = document.visibilityState !== 'visible', busy = now < this.until || !!this.path; if (hidden) return; if (!this.calm || busy || this.dirty > 0) this.raf = requestAnimationFrame(this.frame); if (!busy && now - this.lastDraw < 32) return // 30 fps is plenty for snow
    const dt = Math.min(.05, (now - this.last) / 1000); this.last = now; if (busy && this.lastDraw && this.path) { const g = now - this.lastDraw; this.slow = this.slow * .92 + (g > 27 ? 1 : 0) * .08; if (this.slow > .75 && this.dpr > 1) { this.dpr = Math.max(1, this.dpr - .5); this.slow = 0; this.size() } } this.lastDraw = now; this.dirty--
    if (this.path) { const q = this.path; q.t = Math.min(1, q.t + dt * 1000 / q.ms); const e = ease(q.t); this.pos.copy(this.curve(q.pts, e)); this.tgt.copy(this.curve(q.looks, Math.min(1, e * 1.04))); this.fov = q.f0 + (q.f1 - q.f0) * e; if (q.t >= 1) { this.path = null; this.moving = false; this.doorTo = 0 } }
    const k = 1 - Math.exp(-dt * 7); this.yaw += (this.yawTo - this.yaw) * k; this.shift += (this.shiftTo - this.shift) * k; this.lift += (this.liftTo - this.lift) * k; this.door += (this.doorTo - this.door) * (1 - Math.exp(-dt * 4.5)); const d = this.meshes.get('door'); if (d) d.rotation.y = -this.door * 1.75
    for (let i = 0; i < IDS.length; i++) { this.frost[i] += (this.frostTo[i] - this.frost[i]) * (1 - Math.exp(-dt * 2.4)); this.hover[i] += ((i && i === this.hoverId ? 1 : 0) - this.hover[i]) * k }
    for (const [n, s] of this.show) { const m = this.meshes.get(n); if (!m) continue; s.k += ((s.on ? 1 : 0) - s.k) * (this.calm ? 1 : 1 - Math.exp(-dt * 6)); m.visible = s.k > .02; m.scale.setScalar(Math.max(.001, s.k * (1 + .18 * Math.sin(Math.min(1, s.k) * Math.PI)))) }
    const dog = this.meshes.get('dog'); if (dog && !this.calm) dog.scale.y = 1 + .025 * Math.sin(now / 900)
    this.aim(); this.mat.uniforms.uTime.value = this.calm ? 3 : now / 1000 % 3600; this.r.render(this.scene, this.cam); this.onFrame?.()
  }
  private aim() { const c = this.cam, w = this.el.clientWidth || 1, h = this.el.clientHeight || 1, free = Math.max(.2, 1 - this.shift), tall = Math.max(.3, 1 - this.lift), a = w * free / (h * tall), want = this.focusId ? 26 : 62; let v = this.fov; const half = Math.tan(v * Math.PI / 360) * a, need = Math.tan(want * Math.PI / 360); if (half < need) v = Math.min(this.focusId ? 60 : 74, Math.atan(need / a) * 360 / Math.PI); c.fov = Math.atan(Math.tan(v * Math.PI / 360) / tall) * 360 / Math.PI; c.position.copy(this.pos); const d = this.tgt.clone().sub(this.pos); d.applyAxisAngle(new THREE.Vector3(0, 1, 0), -this.yaw); c.lookAt(this.pos.clone().add(d)); c.setViewOffset(w, h, w * this.shift / 2, h * this.lift / 2, w, h); c.updateProjectionMatrix(); c.updateMatrixWorld() }
  /** Screen position of each named thing, in CSS pixels. */
  spots(ids: string[]): Anchor[] { const w = this.el.clientWidth, h = this.el.clientHeight, v = new THREE.Vector3(); return ids.map(id => { const b = this.boxes.get(id); if (!b) return { id, x: 0, y: 0, on: false, near: 0 }; v.set((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2); const z = v.distanceTo(this.pos); v.project(this.cam); return { id, x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h, on: v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02, near: z } }) }
  pick(x: number, y: number, ids: string[]): string | null { if (!this.ok) return null; const w = this.el.clientWidth, h = this.el.clientHeight, ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x / w * 2 - 1, 1 - y / h * 2), this.cam); let best: string | null = null, size = 1e9; const p = new THREE.Vector3(); for (const id of ids) { const b = this.boxes.get(id); if (!b) continue; const pad = .03, B = new THREE.Box3(new THREE.Vector3(b.min[0] - pad, b.min[1] - pad, b.min[2] - pad), new THREE.Vector3(b.max[0] + pad, b.max[1] + pad, b.max[2] + pad)); if (ray.ray.intersectBox(B, p)) { const s = (b.max[0] - b.min[0] + .05) * (b.max[1] - b.min[1] + .05); if (s < size) { size = s; best = id } } } return best }
  snap(): string { this.aim(); this.r.render(this.scene, this.cam); return this.el.toDataURL('image/webp', .86) }
}
async function unpackLight(buf: ArrayBuffer): Promise<Uint8Array> { const s = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip')), a = new Uint8Array(await new Response(s).arrayBuffer()), n = a.length / 4; for (let p = 0; p < 4; p++) for (let i = 1; i < n; i++) a[p * n + i] = (a[p * n + i] + a[p * n + i - 1]) & 255; return a }
