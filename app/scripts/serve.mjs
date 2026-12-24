// Serves the build from a sub-folder, the way GitHub Pages does: http://localhost:PORT/lukewarm/
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
const port = Number(process.argv[2] ?? 5136), root = new URL('../dist/', import.meta.url).pathname, T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.webmanifest': 'application/manifest+json' }
createServer(async (q, r) => { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (!p.startsWith('/lukewarm/')) { r.writeHead(404); return r.end() } const f = join(root, normalize(p.slice(10) || 'index.html')); try { if (!f.startsWith(root)) throw 0; const b = await readFile(f); r.writeHead(200, { 'content-type': T[extname(f)] ?? 'application/octet-stream' }); r.end(b) } catch { r.writeHead(404); r.end() } }).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}/lukewarm/`))
