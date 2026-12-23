// A calendar file anyone can open. Titles say nothing about illness unless the person asks for it.
export interface CalEvent { start: string; days: number; title: string; note: string }
const plus = (s: string, n: number) => { const [y, m, d] = s.split('-').map(Number), t = new Date(Date.UTC(y, m - 1, d + n)); return t.toISOString().slice(0, 10).replace(/-/g, '') }
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
/** Lines may not pass 75 bytes; continuation lines start with a space. */
export function fold(line: string): string { const enc = new TextEncoder(); let out = '', n = 0; for (const ch of line) { const b = enc.encode(ch).length; if (n + b > 74) { out += '\r\n '; n = 1 } out += ch; n += b } return out }
export function toICS(events: CalEvent[], now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'
  const body = events.flatMap(e => ['BEGIN:VEVENT', `UID:${plus(e.start, 0)}-${e.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}@lukewarm`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${plus(e.start, 0)}`, `DTEND;VALUE=DATE:${plus(e.start, e.days)}`, `SUMMARY:${esc(e.title)}`, `DESCRIPTION:${esc(e.note)}`, 'TRANSP:TRANSPARENT', 'END:VEVENT'])
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lukewarm//EN', 'CALSCALE:GREGORIAN', ...body, 'END:VCALENDAR', ''].map(l => l && fold(l)).join('\r\n')
}
