// Silhouettes for the things people touch. Drawn for this project on a 48 by 48 grid, filled shapes only,
// so the same drawing works as a plain icon and as a mask for knitted cloth.
const r = (x: number, y: number, w: number, h: number, q = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}"/>`
const c = (x: number, y: number, q: number) => `<circle cx="${x}" cy="${y}" r="${q}"/>`
const p = (d: string) => `<path d="${d}"/>`
const ring = (x: number, y: number, R: number, q: number) => `<path fill-rule="evenodd" d="M${x - R} ${y}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0zM${x - q} ${y}a${q} ${q} 0 1 0 ${2 * q} 0a${q} ${q} 0 1 0 ${-2 * q} 0z"/>`
const line = (d: string, w: number) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const key = ring(15, 15, 11, 5) + p('M21 19l4-4 19 19v8h-7v-5h-5v-5h-5z')
export const SHAPES: Record<string, string> = {
  'fridge-handle': p('M9 2h30a3 3 0 0 1 3 3v12H6V5a3 3 0 0 1 3-3zM6 20h36v22a3 3 0 0 1-3 3v2h-5v-2H14v2H9v-2a3 3 0 0 1-3-3z') ,
  'fridge-shelf': r(2, 10, 44, 4, 2) + r(2, 34, 44, 4, 2) + [6, 13, 20.5, 28, 35, 42].map(x => r(x - 1.6, 12, 3.2, 24, 1)).join(''),
  milk: p('M18 2h12v6h-1.5v4c0 4 7.5 6 7.5 14v17a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3V26c0-8 7.5-10 7.5-14V8H18z'),
  'juice-carton': p('M14 2h20v5l6 9v27a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V16l6-9z'),
  can: p('M15 2h18l3 5v34l-3 5H15l-3-5V7z'),
  jar: r(12, 2, 24, 8, 2) + p('M13 12h22c4 2 5 5 5 9v20a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5V21c0-4 1-7 5-9z'),
  veg: p('M22 16C18 16 14 18 15 24c1 7 6 15 9 22 3-7 8-15 9-22 1-6-3-8-7-8zM22 14C20 9 14 8 10 9c2 4 6 7 12 6zM26 14c2-5 8-6 12-5-2 4-6 7-12 6zM24 13c-3-4-2-8 0-11 2 3 3 7 0 11z'),
  'freezer-drawer': `<path fill-rule="evenodd" d="M4 8h40a2 2 0 0 1 2 2v28a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2zM14 15v6h20v-6z"/>`,
  'frozen-peas': p('M9 4l3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3v6c-2 10-2 20 1 34H8c3-14 3-24 1-34z'),
  counter: p('M2 12h44v9H2zM5 24h38v20h-5V30H10v14H5z'),
  cutlery: p('M8 2h3v12h2V2h3v12h2V2h3v15c0 4-2 5-4 6v23h-5V23c-2-1-4-2-4-6zM30 2c7 2 9 10 9 18l-1 6h-3v20h-5z'),
  'wooden-spoon': p('M24 1c7 0 11 6 11 12s-4 10-8 11l1 20a4 4 0 0 1-8 0l1-20c-4-1-8-5-8-11S17 1 24 1z'),
  'hand-wash': p('M4 8h22a12 12 0 0 1 12 12v6H27v-5a3 3 0 0 0-3-3H4zM11 2h12v4H11z') + p('M32.5 30c4 6 5.5 8 5.5 11a5.5 5.5 0 0 1-11 0c0-3 1.5-5 5.5-11z'),
  'bath-tap': p('M4 14h24a14 14 0 0 1 14 14v10H31v-8a5 5 0 0 0-5-5H4zM14 3h14v4h-5v5h-4V7h-5z') + r(1, 11, 5, 17, 1),
  tiles: r(3, 3, 19, 19, 1) + r(26, 3, 19, 19, 1) + r(3, 26, 19, 19, 1) + r(26, 26, 19, 19, 1),
  toothbrush: p('M20 47a3.5 3.5 0 0 1-3.5-3.5L18 23V4a3 3 0 0 1 3-3h2v22l1 20.5A3.5 3.5 0 0 1 20 47z') + [3, 7, 11, 15].map(y => r(24, y, 9, 3, 1)).join(''),
  banister: p('M1 21L45 3l2 7L3 28z') + r(8, 27, 4, 19) + r(21, 22, 4, 24) + r(34, 16, 4, 30),
  window: `<path fill-rule="evenodd" d="M5 2h38v44H5zM10 7v15h11.5V7zM26.5 7v15H38V7zM10 27v14h11.5V27zM26.5 27v14H38V27z"/>`,
  laundry: p('M1 5h46v3H1z') + p('M15 8h5c1 3 7 3 8 0h5l9 7-4 8-4-2v24H14V21l-4 2-4-8z'),
  'front-door': r(6, 2, 13, 44, 3) + p('M10 16h28a5 5 0 0 1 0 10H10z'),
  keys: key,
  mailbox: p('M12 8h24a10 10 0 0 1 10 10v14H2V18A10 10 0 0 1 12 8zM21 34h7v13h-7z') + r(35, 2, 4, 10) + r(35, 2, 10, 5),
  rail: p('M1 14L41 4l5 0v6l-4 1L2 21z') + r(5, 17, 4, 29) + r(16, 14, 4, 32) + r(27, 11, 4, 35) + r(38, 8, 4, 38),
  'dog-lead': ring(24, 9, 8, 4) + p('M20 17h8v6h-8z') + `<path fill-rule="evenodd" d="M24 22c8 0 12 6 12 12s-4 13-12 13-12-7-12-13S16 22 24 22zM24 28c-4 0-6 3-6 6s2 7 6 7 6-4 6-7-2-6-6-6z"/>`,
  wheel: ring(24, 24, 22, 16) + c(24, 24, 6) + r(6, 21, 14, 6) + r(28, 21, 14, 6) + r(21, 28, 6, 14),
  'car-door': `<path fill-rule="evenodd" d="M4 46V24L20 4h24v42zM14 23h25V9H23zM29 29v5h11v-5z"/>`,
  belt: p('M15 1h18v17H15z') + `<path fill-rule="evenodd" d="M10 20h28a3 3 0 0 1 3 3v17a7 7 0 0 1-7 7H14a7 7 0 0 1-7-7V23a3 3 0 0 1 3-3zM15 31v7h18v-7z"/>`,
  fuel: `<path fill-rule="evenodd" d="M6 3h22a2 2 0 0 1 2 2v41H4V5a2 2 0 0 1 2-2zM9 8v11h16V8z"/>` + line('M31 26h4v10a4 4 0 0 0 8 0V16l-7-7', 4),
  trolley: p('M1 5h8l2 6h35l-5 20H14L7 10H1z') + c(18, 40, 5) + c(36, 40, 5),
  chiller: p('M19 1h10v7c0 3 6 5 6 11v23a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4V19c0-6 6-8 6-11z'),
  'bus-pole': r(21, 1, 7, 46, 3) + p('M7 17c0-4 4-6 8-6h18c5 0 8 3 8 8s-3 8-8 8H15c-5 0-8-3-8-7z'),
  icecream: p('M24 1c8 0 13 6 13 13 2 1 3 2 3 4a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4c0-2 1-3 3-4C11 7 16 1 24 1zM13 25h22L24 47z'),
  glass: p('M8 3h32l-4 40a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3z'),
  mug: p('M4 8h30v31a7 7 0 0 1-7 7H11a7 7 0 0 1-7-7z') + line('M34 15h4a6 6 0 0 1 6 6v5a7 7 0 0 1-7 7h-3', 5),
  fruit: c(15, 35, 11) + c(35, 33, 11) + line('M15 24C18 14 24 7 33 3M34 22c0-8-1-14-1-19', 3.2) + p('M33 3c5-3 10-2 13 1-4 4-9 4-13-1z'),
  walk: p('M7 16c0-7 4-13 11-13h9c7 0 11 6 11 13v12h-3c4 0 8-3 9-7l3 3c0 8-5 14-12 15H7z') + r(7, 41, 28, 6, 2),
  glove: p('M12 45V28L6 20a4 4 0 0 1 6-5l3 3V7a3.5 3.5 0 0 1 7 0V4a3.5 3.5 0 0 1 7 0v3a3.5 3.5 0 0 1 7 0v5a3 3 0 0 1 6 0v17c0 6-3 9-5 11v5z'),
  sleeve: p('M8 6h32v36H8z') + r(3, 17, 42, 14, 3),
  own: p('M24 2l19 11v22L24 46 5 35V13z'),
}
const KIND: [RegExp, string][] = [[/key/i, 'keys'], [/glass|cup/i, 'glass'], [/mug/i, 'mug'], [/bottle/i, 'chiller'], [/can\b/i, 'can'], [/door/i, 'front-door'], [/rail|bannister/i, 'rail'], [/tap|faucet|sink/i, 'bath-tap'], [/wheel/i, 'wheel'], [/jar/i, 'jar'], [/fork|knife|spoon/i, 'cutlery']]
/** The drawing for a touch: its own if it is from the library, a close cousin for things people add themselves. */
export const shapeFor = (id: string, name = ''): string => id in SHAPES ? id : KIND.find(([k]) => k.test(name))?.[1] ?? 'own'
