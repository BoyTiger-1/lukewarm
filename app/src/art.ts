// Everything that is drawn from a temperature: the colour scale, the fingerprint, the knitted days.
export type RGB = [number, number, number]
// Skin temperature in C to colour: lamp yellow through ember and plum to ice.
const STOPS: [number, RGB][] = [[2, [214, 240, 255]], [8, [120, 188, 250]], [14, [44, 104, 214]], [18, [66, 58, 160]], [21.5, [132, 44, 116]], [25, [206, 62, 60]], [28.5, [240, 116, 44]], [33, [255, 204, 112]]]
export function heat(t: number): RGB { if (t <= STOPS[0][0]) return STOPS[0][1]; for (let i = 1; i < STOPS.length; i++) if (t <= STOPS[i][0]) { const [a, x] = STOPS[i - 1], [b, y] = STOPS[i], k = (t - a) / (b - a); return x.map((v, j) => v + (y[j] - v) * k) as RGB } return STOPS[STOPS.length - 1][1] }
/** The same scale slid so that this person's line always falls at the turn from plum to blue. */
export const feel = (t: number, line: number): RGB => heat(20 + (t - line) * (t < line ? 1.15 : 13 / Math.max(5, 33 - line)))
export const css = (c: RGB): string => `rgb(${c.map(Math.round).join(' ')})`
/** Colour of a day, from how high the line stands: high means ordinary cold things bite. */
export const dayColor = (line: number): RGB => heat(20.5 - (line - 17.5) * 2.1)

/** A fingertip seen from below. Every ridge is coloured by the skin temperature there; the thing touches the middle. */
export function fingerprint(cv: HTMLCanvasElement, contact: number, rest: number, line: number, press = 1) {
  const dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr) }
  const g = cv.getContext('2d')!; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); const cx = w / 2, R = Math.min(w * .43, h * .40), cy = R * 1.12, edge = (a: number) => { const c = Math.cos(a), s = Math.sin(a); return s > 0 ? R / Math.max(.0001, Math.sqrt(c * c + (s * .42) ** 2)) : R / Math.sqrt(c * c + (s / 1.1) ** 2) }, T = (x: number, y: number) => { const d = Math.hypot((x - cx) / R, (y - cy) / (R * 1.08)); return rest - (rest - contact) * press * Math.exp(-(d ** 3.2) * 2.4) }
  // skin
  const path = () => { g.beginPath(); g.moveTo(cx - R, h + 4); g.lineTo(cx - R, cy); g.bezierCurveTo(cx - R, cy - R * 1.42, cx + R, cy - R * 1.42, cx + R, cy); g.lineTo(cx + R, h + 4); g.closePath() }
  g.save(); path(); const grad = g.createRadialGradient(cx, cy, 0, cx, cy, R * 1.7); for (let i = 0; i <= 12; i++) { const d = i / 12 * 1.7, t = rest - (rest - contact) * press * Math.exp(-(d ** 3.2) * 2.4); grad.addColorStop(i / 12, css(feel(t, line).map(v => v * .55 + 14) as RGB)) } g.fillStyle = grad; g.fill(); g.clip()
  // ridges: a whorl that opens into arches lower down
  const step = Math.max(6.5, R / 19); g.lineCap = 'round'; g.lineWidth = step * .56
  for (let r = step * .5, n = 0; r < R * 2.6; r += step, n++) { let px = 0, py = 0; const N = Math.max(20, Math.round(r * 1.5)); for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2 + n * .7, low = Math.max(0, Math.sin(a)), wob = 1 + .035 * Math.sin(a * 3 + r * .05) + .02 * Math.sin(a * 7 + n), x = cx + Math.cos(a) * r * wob * (.86 + .10 * low), y = cy + r * .05 + Math.sin(a) * r * wob * (1.06 + low * .35); if (i && !((i * 7 + n * 13) % 97 === 0)) { const t = T((x + px) / 2, (y + py) / 2); g.strokeStyle = css(feel(t, line)); g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke() } px = x; py = y } }
  g.restore(); void edge
  // where skin is below the line
  if (press > .02 && rest - (rest - contact) * press < line) { const k = (rest - line) / ((rest - contact) * press), d = (Math.log(1 / k) / 2.4) ** (1 / 3.2); g.setLineDash([2, 7]); g.lineWidth = 3; g.lineCap = 'round'; g.strokeStyle = '#fff'; g.beginPath(); g.ellipse(cx, cy, d * R, d * R * 1.08, 0, 0, 7); g.stroke(); g.setLineDash([]) }
}
/** A knitted sheet with one colour per block. */
export function knitted(cv: HTMLCanvasElement, cols: number, rows: number, at: (c: number, r: number) => RGB | null, per = 6) {
  const dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); const g = cv.getContext('2d')!; g.scale(dpr, dpr); const bw = w / cols, bh = h / rows, sw = bw / per, n = Math.max(3, Math.round(bh / (sw * .86))), sh = bh / n; g.lineCap = 'round'
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const k = at(c, r); if (!k) continue; const dark = k.map(v => v * .52) as RGB; g.fillStyle = css(dark); g.fillRect(c * bw, r * bh, bw + .5, bh + .5); for (let j = 0; j < n; j++) for (let i = 0; i < per; i++) { const x = c * bw + (i + .5) * sw, y = r * bh + j * sh, q = 1 + (((i * 31 + j * 17 + c * 7 + r * 3) % 11) / 11 - .5) * .16, border = i === 0 || i === per - 1 || j === 0 || j === n - 1 ? .86 : 1; for (const s of [-1, 1]) { g.lineWidth = sw * .4; g.strokeStyle = css(k.map(v => Math.min(255, v * q * border * (s < 0 ? 1.05 : .93))) as RGB); g.beginPath(); g.moveTo(x + s * sw * .08, y + sh * 1.02); g.quadraticCurveTo(x + s * sw * .14, y + sh * .5, x + s * sw * .36, y + sh * .2); g.stroke() } } }
}
