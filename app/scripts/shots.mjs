import { chromium } from 'playwright'
// Reduced motion: a full-page capture briefly changes the page size, and a cloth caught mid-dye shows shifted colors.
import { mkdirSync } from 'node:fs'
const [out = '/tmp/shots', sizes = '1440x900', only = ''] = process.argv.slice(2); mkdirSync(out, { recursive: true })
const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
for (const sz of sizes.split(',')) { const [w, h] = sz.split('x').map(Number), c = await b.newContext({ viewport: { width: w, height: h }, locale: 'en-US', hasTouch: w < 700, reducedMotion: 'reduce' }), p = await c.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log('CONSOLE', m.text()))
  const go = async (r, n, full = true) => { if (only && !only.split(',').includes(n)) return; await p.goto('http://localhost:5109/#/' + r); await p.waitForTimeout(1300); const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (ov > 0) console.log('OVERFLOW', sz, n, ov); await p.screenshot({ path: `${out}/${n}-${w}.png`, fullPage: full }) }
  await p.goto('http://localhost:5109/'); await p.waitForTimeout(1500)
  if (!only || only.includes('land')) { await p.screenshot({ path: `${out}/land0-${w}.png` }); for (let i = 1; i < 5; i++) { await p.evaluate(k => scrollTo(0, innerHeight * k), i === 4 ? 4 : i); await p.waitForTimeout(1900); await p.screenshot({ path: `${out}/land${i}-${w}.png` }) } await p.evaluate(() => scrollTo(0, 0)) }
  await go('start', 'start'); await p.goto('http://localhost:5109/#/'); await p.waitForTimeout(600); await p.click('text=Try it with a sample person'); await p.waitForTimeout(800)
  for (const [r, n] of [['today', 'today'], ['home', 'home'], ['home/front-door', 'thing'], ['changes', 'changes'], ['out', 'out'], ['when', 'when'], ['tags', 'tags'], ['drinks', 'drinks'], ['blanket', 'blanket'], ['log', 'log'], ['log/can', 'logone'], ['summary', 'summary'], ['card/make', 'cardmake'], ['evidence', 'evidence'], ['settings', 'settings'], ['help', 'help']]) await go(r, n)
  await c.close() }
await b.close()
