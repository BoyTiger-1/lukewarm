// Evening theme, print layout, a card as its reader sees it, and a covered curve.
import { chromium } from 'playwright'
const out = process.argv[2], b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), c = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' }), p = await c.newPage(), U = 'http://localhost:5109/'
await p.goto(U); await p.getByText('Try it with a sample person').first().click(); await p.waitForTimeout(500)
const shot = async (r, n, f = true) => { await p.goto(U + '#/' + r); await p.waitForTimeout(1100); await p.screenshot({ path: `${out}/${n}.png`, fullPage: f }) }
await p.goto(U + '#/card/make'); await p.getByLabel(/Your name/).fill('Sam'); const u = await p.locator('.url').inputValue(); await shot(u.split('#/')[1], 'card')
await p.goto(U + '#/home/front-door'); await p.getByRole('radio', { name: 'Insulated glove' }).check(); await p.mouse.move(600, 500); await p.waitForTimeout(400); await p.screenshot({ path: out + '/thing-glove.png' })
await p.goto(U + '#/today'); await p.waitForTimeout(500); await p.getByRole('button', { name: /^Apply/ }).click(); await p.waitForTimeout(1700); await p.screenshot({ path: out + '/today-after.png', fullPage: true })
await p.goto(U + '#/out'); await p.getByText('Put gloves on for all of it').click(); await p.waitForTimeout(700); await p.screenshot({ path: out + '/out-gloves.png', fullPage: true })
await p.goto(U + '#/settings'); await p.getByRole('radio', { name: 'Evening' }).check(); for (const r of ['today', 'blanket', 'evidence', 'home/can']) await shot(r, 'eve-' + r.replace('/', '-'))
for (const r of ['changes', 'summary']) { await p.goto(U + '#/' + r); await p.waitForTimeout(500); await p.pdf({ path: `${out}/${r}.pdf`, format: 'Letter', margin: { top: '14mm', bottom: '14mm', left: '14mm', right: '14mm' } }) }
await b.close()
