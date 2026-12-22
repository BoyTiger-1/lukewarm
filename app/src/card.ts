// The helper card travels inside its own link: no server, no copy.
export interface CardData { n: string; l: number; u: 'C' | 'F'; f: string[]; x: string[]; d: string }
export const pack = (c: CardData): string => { let b = ''; for (const x of new TextEncoder().encode(JSON.stringify(c))) b += String.fromCharCode(x); return btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') }
export function unpack(s: string): CardData | null {
  try {
    const c = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), x => x.charCodeAt(0))))
    const list = (a: unknown): a is string[] => Array.isArray(a) && a.length <= 30 && a.every(q => typeof q === 'string' && q.length <= 120)
    return typeof c.n === 'string' && c.n.length <= 40 && Number.isFinite(c.l) && list(c.f) && list(c.x) && typeof c.d === 'string' && (c.u === 'C' || c.u === 'F') ? c : null
  } catch { return null }
}
