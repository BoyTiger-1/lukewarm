// Still pictures of each room, for the moment before the house is drawn and for browsers without WebGL.
// Start `npm run dev` first, then: CHROME=/path/to/chrome node scripts/posters.mjs
import { mkdirSync, writeFileSync } from 'node:fs'
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright')
const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' })
mkdirSync(new URL('../public/rooms/', import.meta.url), { recursive: true })
await p.goto(process.env.URL ?? 'http://localhost:5135/'); await p.waitForSelector('.house.up'); await p.waitForTimeout(2500)
for (const v of ['porch', 'out', 'hall', 'living', 'kitchen', 'bath']) { await p.evaluate(v => { const w = window.__world; w.cover(0, 0); w.go(v, null, true); w.kick(1000) }, v); await p.waitForTimeout(900); const d = await p.evaluate(() => window.__world.snap()); const f = Buffer.from(d.split(',')[1], 'base64'); writeFileSync(new URL(`../public/rooms/${v}.webp`, import.meta.url), f); console.log(v, f.length) }
await b.close()
