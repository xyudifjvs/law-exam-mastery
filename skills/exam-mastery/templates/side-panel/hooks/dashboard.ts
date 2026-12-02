// Pure SVG builder for the exam mastery pane. No engine calls, so it can
// be previewed outside Claude Code with `node --experimental-strip-types`.
import type { Check, Chunk, Tracker } from '../types/index.d.ts'

const W = 400
const PAD = 14

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function cut(s: string, n: number): string {
  return s.length <= n ? s : s.slice(0, n - 1).trimEnd() + '…'
}

function countdown(examIso: string, now: number): { big: string; small: string } {
  const ms = Date.parse(examIso) - now
  if (!Number.isFinite(ms)) return { big: '', small: '' }
  if (ms <= 0) return { big: 'Now', small: 'exam time' }
  const h = Math.floor(ms / 3_600_000)
  const d = Math.floor(h / 24)
  if (d > 0) return { big: `${d}d ${h % 24}h`, small: 'until the final' }
  const m = Math.floor((ms % 3_600_000) / 60_000)
  return { big: `${h}h ${m}m`, small: 'until the final' }
}

function ago(iso: string | null | undefined, now: number): string {
  if (!iso) return 'never'
  const ms = now - Date.parse(iso)
  if (!Number.isFinite(ms)) return ''
  const m = Math.floor(ms / 60_000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

export function latestCheck(t: Tracker): { chunk: Chunk; check: Check } | null {
  let best: { chunk: Chunk; check: Check } | null = null
  let bestAt = -Infinity
  for (const u of t.units) for (const chunk of u.chunks) for (const check of chunk.checks) {
    const at = Date.parse(check.date)
    if (Number.isFinite(at) && at >= bestAt) {
      bestAt = at
      best = { chunk, check }
    }
  }
  return best
}

// Consecutive passes, newest first, across every chunk.
export function streak(t: Tracker): number {
  const all = t.units
    .flatMap(u => u.chunks.flatMap(c => c.checks))
    .filter(c => Number.isFinite(Date.parse(c.date)))
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
  let n = 0
  for (const c of all) {
    if (c.result !== 'pass') break
    n++
  }
  return n
}

// Longest run of passes in the whole history.
export function bestStreak(t: Tracker): number {
  const all = t.units
    .flatMap(u => u.chunks.flatMap(c => c.checks))
    .filter(c => Number.isFinite(Date.parse(c.date)))
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
  let best = 0
  let run = 0
  for (const c of all) {
    run = c.result === 'pass' ? run + 1 : 0
    best = Math.max(best, run)
  }
  return best
}

// The quiet streak counter: 10 circles, light green as they fill. The newest one pops in.
export const DOTS_W = 270
export const DOTS_H = 22
export function streakDotsSvg(s: number, best: number, fresh: boolean): string {
  const n = Math.max(0, Math.min(10, s))
  const dots: string[] = []
  for (let i = 0; i < 10; i++) {
    const cx = 9 + i * 18
    const isNew = fresh && i === n - 1
    if (i < n) dots.push(`<circle cx="${cx}" cy="11" r="6.4" class="on${isNew ? ' pop' : ''}"/>`)
    else dots.push(`<circle cx="${cx}" cy="11" r="5.7" class="off"/>`)
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${DOTS_W} ${DOTS_H}" width="${DOTS_W}" height="${DOTS_H}">` +
    `<style>` +
    `.on{fill:#86efac}.off{fill:none;stroke:#9aa1ab;stroke-opacity:.45;stroke-width:1.5}` +
    `.t{fill:#9aa1ab;font-size:13px;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",sans-serif}` +
    `.pop{transform-box:fill-box;transform-origin:center;animation:pop .55s cubic-bezier(.2,1.8,.4,1)}` +
    `@keyframes pop{0%{transform:scale(.3)}100%{transform:scale(1)}}` +
    `@media (prefers-color-scheme: dark){.on{fill:#4ade80}.off{stroke:#6e7681}}` +
    `</style>` +
    dots.join('') +
    `<text x="${9 + 10 * 18 + 2}" y="15.5" class="t">best ${best}</text>` +
    `</svg>`
  )
}

// The 10-in-a-row banner for the band above the prompt: confetti burst, shake, rainbow text.
export function streakSvg(s: number, best: number): string {
  const BW = 600
  const BH = 46
  let seed = s * 9301 + 49297
  const rnd = () => {
    seed = (seed * 9301 + 49297) % 233280
    return seed / 233280
  }
  const colors = ['#ff4d4d', '#ffb020', '#ffe14d', '#3ddc84', '#3b82f6', '#a855f7', '#ff5fb2']
  const bits: string[] = []
  for (let i = 0; i < 46; i++) {
    const x = (rnd() * BW).toFixed(0)
    const w = (3 + rnd() * 4).toFixed(1)
    const h = (6 + rnd() * 6).toFixed(1)
    const dur = (1.3 + rnd() * 1.4).toFixed(2)
    const delay = (rnd() * 0.7).toFixed(2)
    const spin = rnd() > 0.5 ? 1 : -1
    bits.push(`<rect x="${x}" y="-14" width="${w}" height="${h}" rx="1" fill="${colors[i % colors.length]}" class="cf" style="animation-duration:${dur}s;animation-delay:${delay}s;--r:${spin * (200 + Math.round(rnd() * 400))}deg"/>`)
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BW} ${BH}">` +
    `<style>` +
    `text{font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","Helvetica Neue",sans-serif}` +
    `.cf{opacity:0;animation-name:fall;animation-timing-function:cubic-bezier(.3,.6,.6,1);animation-fill-mode:forwards;transform-box:fill-box;transform-origin:center}` +
    `@keyframes fall{0%{opacity:1;transform:translateY(0) rotate(0)}85%{opacity:1}100%{opacity:0;transform:translateY(${BH + 20}px) rotate(var(--r))}}` +
    `.shake{animation:shake .6s ease-in-out 1}` +
    `@keyframes shake{0%,100%{transform:translateX(0)}20%{transform:translateX(-6px) rotate(-1deg)}40%{transform:translateX(6px) rotate(1deg)}60%{transform:translateX(-4px)}80%{transform:translateX(4px)}}` +
    `.pulse{animation:pulse 1.1s ease-in-out infinite;transform-box:fill-box;transform-origin:center}` +
    `@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}` +
    `.rb{animation:hue 2.4s linear infinite}@keyframes hue{to{filter:hue-rotate(360deg)}}` +
    `.sub{fill:#9aa1ab;font-size:12px}` +
    `</style>` +
    `<defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#ff4d4d"/><stop offset=".35" stop-color="#ffb020"/><stop offset=".7" stop-color="#a855f7"/><stop offset="1" stop-color="#3b82f6"/></linearGradient></defs>` +
    `<rect x="1" y="1" width="${BW - 2}" height="${BH - 2}" rx="12" fill="none" stroke="url(#g)" stroke-width="2" class="rb"/>` +
    `<g class="shake"><g class="rb"><text x="${BW / 2}" y="31" text-anchor="middle" font-size="22" font-weight="800" fill="url(#g)" class="pulse">🔥 ${s} IN A ROW 🔥</text></g></g>` +
    `<text x="${BW - 16}" y="29" text-anchor="end" class="sub">best ${best}</text>` +
    bits.join('') +
    `</svg>`
  )
}

const LEVEL_WORD = ['not started', 'recognize', 'rule w/ hints', 'rule cold', 'applies', 'exam-ready']

function arc(cx: number, cy: number, r: number, frac: number): string {
  const f = Math.max(0, Math.min(0.9999, frac))
  if (f <= 0) return ''
  const a = -Math.PI / 2 + f * 2 * Math.PI
  const x = cx + r * Math.cos(a)
  const y = cy + r * Math.sin(a)
  const large = f > 0.5 ? 1 : 0
  return `M ${cx} ${cy - r} A ${r} ${r} 0 ${large} 1 ${x.toFixed(2)} ${y.toFixed(2)}`
}

const STYLE = `
.bg{fill:#ffffff}.card{fill:#f6f7f9;stroke:#e6e8ec}.ink{fill:#1f2328}.mute{fill:#6b7280}.faint{fill:#9aa1ab}
.track{stroke:#e6e8ec}.pip0{fill:#e3e6ea}.rail{fill:#e6e8ec}.hl{fill:#fbeee8}
.l1{fill:#e5534b}.l2{fill:#f0883e}.l3{fill:#d4a72c}.l4{fill:#2da44e}.l5{fill:#3b82f6}
.acc{fill:#d97757}.accs{stroke:#d97757}.warn{fill:#d4a72c}.bad{fill:#e5534b}.good{fill:#2da44e}
@media (prefers-color-scheme: dark){
.bg{fill:#1b1c1f}.card{fill:#24262a;stroke:#303338}.ink{fill:#eceef1}.mute{fill:#9ba3ae}.faint{fill:#6e7681}
.track{stroke:#33363c}.pip0{fill:#33363c}.rail{fill:#33363c}.hl{fill:#3a2a24}
.l4{fill:#3fb950}.l5{fill:#58a6ff}
}
text{font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Helvetica Neue",sans-serif}
.t-xl{font-size:26px;font-weight:700}.t-lg{font-size:15px;font-weight:650}.t-md{font-size:12.5px}
.t-sm{font-size:11px}.t-xs{font-size:10px}.b{font-weight:650}
.row:hover .rowbg{opacity:1}.rowbg{opacity:0}
.flash{animation:flash 1.1s ease-out forwards}@keyframes flash{0%{opacity:.32}100%{opacity:0}}
.pop{animation:pop .5s cubic-bezier(.2,1.6,.4,1)}@keyframes pop{0%{transform:scale(.92)}60%{transform:scale(1.03)}100%{transform:scale(1)}}
.pop{transform-box:fill-box;transform-origin:center}
.okbg{fill:#e6f4ea}.badbg{fill:#fdecea}.midbg{fill:#fdf3dc}
@media (prefers-color-scheme: dark){.okbg{fill:#1d3325}.badbg{fill:#3a2222}.midbg{fill:#3a3120}}
`

export function buildSvg(t: Tracker, now: number): { svg: string; alt: string; width: number; height: number } {
  const chunks: Chunk[] = t.units.flatMap(u => u.chunks)
  const total = chunks.reduce((s, c) => s + (c.level || 0), 0)
  const max = chunks.length * 5
  const pct = max ? Math.round((100 * total) / max) : 0
  const ready = chunks.filter(c => c.level >= 4).length
  const started = chunks.filter(c => c.level >= 1).length
  const focus = chunks.find(c => c.id === t.focus)
  const cd = countdown(t.exam, now)
  const parts: string[] = []
  let y = PAD

  // Header card: ring gauge, countdown, stats.
  const hH = 112
  parts.push(`<rect class="card" x="${PAD}" y="${y}" width="${W - 2 * PAD}" height="${hH}" rx="14"/>`)
  const cx = PAD + 56
  const cy = y + hH / 2
  parts.push(`<circle cx="${cx}" cy="${cy}" r="38" fill="none" class="track" stroke-width="9"/>`)
  const p = arc(cx, cy, 38, total / (max || 1))
  if (p) parts.push(`<path d="${p}" fill="none" class="accs" stroke-width="9" stroke-linecap="round"/>`)
  parts.push(`<text x="${cx}" y="${cy + 4}" text-anchor="middle" class="ink t-lg">${pct}%</text>`)
  parts.push(`<text x="${cx}" y="${cy + 18}" text-anchor="middle" class="mute t-xs">mastery</text>`)
  const tx = PAD + 112
  parts.push(`<text x="${tx}" y="${y + 26}" class="mute t-sm b">${esc(cut((t.examLabel ?? t.course).toUpperCase(), 44))}</text>`)
  parts.push(`<text x="${tx}" y="${y + 58}" class="ink t-xl">${esc(cd.big)}</text>`)
  parts.push(`<text x="${tx}" y="${y + 74}" class="mute t-sm">${esc(cd.small)}</text>`)
  parts.push(`<text x="${tx}" y="${y + 97}" class="t-sm"><tspan class="good b">${ready}</tspan><tspan class="mute"> of ${chunks.length} exam-ready</tspan><tspan class="ink b" dx="12">${started}</tspan><tspan class="mute"> started</tspan></text>`)
  y += hH + 10

  // Last graded answer: a result pill, popped in and flashing the panel when it is fresh.
  const latest = latestCheck(t)
  let flash = ''
  if (latest) {
    const r = latest.check.result
    const fresh = now - Date.parse(latest.check.date) < 30_000
    const cls = r === 'pass' ? 'good' : r === 'miss' ? 'bad' : 'warn'
    const bg = r === 'pass' ? 'okbg' : r === 'miss' ? 'badbg' : 'midbg'
    const word = r === 'pass' ? '✓ Correct' : r === 'miss' ? '✗ Missed' : '◐ Partly right'
    const extra = cut(latest.check.note ?? '', 34)
    parts.push(`<g class="${fresh ? 'pop' : ''}">`)
    parts.push(`<rect class="${bg}" x="${PAD}" y="${y}" width="${W - 2 * PAD}" height="34" rx="10"/>`)
    parts.push(`<text x="${PAD + 14}" y="${y + 22}" class="t-md"><tspan class="${cls} b">${word}</tspan><tspan class="mute" dx="8">${esc(cut(latest.chunk.name, 26))}</tspan></text>`)
    if (extra) parts.push(`<text x="${W - PAD - 12}" y="${y + 22}" text-anchor="end" class="mute t-sm">${esc(extra)}</text>`)
    parts.push(`</g>`)
    if (fresh) flash = `<rect class="${cls} flash" x="0" y="0" width="${W}" height="100%"/>`
    y += 34 + 10
  }

  // Now studying.
  if (focus) {
    parts.push(`<rect class="hl" x="${PAD}" y="${y}" width="${W - 2 * PAD}" height="34" rx="10"/>`)
    parts.push(`<circle cx="${PAD + 16}" cy="${y + 17}" r="4" class="acc"/>`)
    parts.push(`<text x="${PAD + 28}" y="${y + 21}" class="t-md"><tspan class="acc b">Now  </tspan><tspan class="ink">${esc(cut(focus.name, 38))}</tspan></text>`)
    parts.push(`<text x="${W - PAD - 12}" y="${y + 21}" text-anchor="end" class="mute t-sm">${focus.level}/5</text>`)
    y += 34 + 10
  }

  // Units.
  for (const u of t.units) {
    const uTotal = u.chunks.reduce((s, c) => s + (c.level || 0), 0)
    const uPct = Math.round((100 * uTotal) / (u.chunks.length * 5))
    const rowH = 22
    const cardH = 40 + u.chunks.length * rowH + 6
    parts.push(`<rect class="card" x="${PAD}" y="${y}" width="${W - 2 * PAD}" height="${cardH}" rx="12"/>`)
    parts.push(`<text x="${PAD + 12}" y="${y + 21}" class="ink t-md b">${esc(u.name)}</text>`)
    parts.push(`<text x="${W - PAD - 12}" y="${y + 21}" text-anchor="end" class="mute t-sm b">${uPct}%</text>`)
    const railW = W - 2 * PAD - 24
    parts.push(`<rect class="rail" x="${PAD + 12}" y="${y + 28}" width="${railW}" height="4" rx="2"/>`)
    if (uPct > 0) parts.push(`<rect class="acc" x="${PAD + 12}" y="${y + 28}" width="${Math.max(4, (railW * uPct) / 100)}" height="4" rx="2"/>`)
    let ry = y + 40
    for (const c of u.chunks) {
      const isFocus = c.id === t.focus
      const tip = [
        `${c.fullName ?? c.name} (${c.rules})`,
        `Level ${c.level}/5: ${LEVEL_WORD[c.level] ?? ''}`,
        c.lastTested ? `Last tested ${ago(c.lastTested, now)}` : 'Not tested yet',
        ...c.weaknesses.slice(-3).map(w => `Weak: ${w}`),
        ...c.strengths.slice(-2).map(s => `Strong: ${s}`),
      ].join('\n')
      parts.push(`<g class="row"><title>${esc(tip)}</title>`)
      parts.push(`<rect class="rowbg hl" x="${PAD + 4}" y="${ry - 1}" width="${W - 2 * PAD - 8}" height="${rowH - 2}" rx="6"/>`)
      if (isFocus) parts.push(`<rect class="acc" x="${PAD + 4}" y="${ry + 3}" width="3" height="${rowH - 10}" rx="1.5"/>`)
      parts.push(`<text x="${PAD + 12}" y="${ry + 14}" class="${isFocus ? 'ink b' : 'ink'} t-md">${esc(cut(c.name, 32))}</text>`)
      const pipX = W - PAD - 12 - 5 * 13 + 3
      for (let i = 0; i < 5; i++) {
        const cls = i < c.level ? `l${c.level}` : 'pip0'
        parts.push(`<rect class="${cls}" x="${pipX + i * 13}" y="${ry + 6}" width="10" height="10" rx="3"/>`)
      }
      const cite = c.cite ?? ''
      if (cite) parts.push(`<text x="${pipX - 8}" y="${ry + 14}" text-anchor="end" class="faint t-xs">${esc(cite)}</text>`)
      if (c.weaknesses.length > 0) {
        const wx = pipX - 8 - cite.length * 5.4 - 9
        parts.push(`<circle cx="${wx.toFixed(1)}" cy="${ry + 10.5}" r="3.5" class="warn"/>`)
      }
      parts.push(`</g>`)
      ry += rowH
    }
    y += cardH + 10
  }

  // Watch list.
  const watch = chunks
    .filter(c => c.weaknesses.length > 0)
    .sort((a, b) => a.level - b.level || b.weaknesses.length - a.weaknesses.length)
    .slice(0, 5)
  if (watch.length > 0) {
    const cardH = 38 + watch.length * 34
    parts.push(`<rect class="card" x="${PAD}" y="${y}" width="${W - 2 * PAD}" height="${cardH}" rx="12"/>`)
    parts.push(`<text x="${PAD + 12}" y="${y + 22}" class="ink t-md b">Watch list</text>`)
    let wy = y + 38
    for (const c of watch) {
      parts.push(`<circle cx="${PAD + 17}" cy="${wy + 5}" r="3.5" class="l${Math.max(1, c.level)}"/>`)
      parts.push(`<text x="${PAD + 28}" y="${wy + 9}" class="ink t-sm b">${esc(cut(c.name, 44))}</text>`)
      parts.push(`<text x="${PAD + 28}" y="${wy + 23}" class="mute t-sm">${esc(cut(c.weaknesses[c.weaknesses.length - 1] ?? "", 56))}</text>`)
      wy += 34
    }
    y += cardH + 10
  }

  // Handout answer check.
  const ac = t.answerCheck
  if (ac) {
    const n = ac.correct + ac.incomplete + ac.wrong + ac.cantTell
    const cardH = 70
    parts.push(`<rect class="card" x="${PAD}" y="${y}" width="${W - 2 * PAD}" height="${cardH}" rx="12"/>`)
    parts.push(`<text x="${PAD + 12}" y="${y + 22}" class="ink t-md b">Your handout answers, checked</text>`)
    parts.push(`<text x="${W - PAD - 12}" y="${y + 22}" text-anchor="end" class="mute t-sm">${n} answers</text>`)
    const bw = W - 2 * PAD - 24
    let bx = PAD + 12
    const segs: [number, string][] = [[ac.correct, 'good'], [ac.incomplete, 'warn'], [ac.wrong, 'bad'], [ac.cantTell, 'pip0']]
    parts.push(`<rect class="rail" x="${bx}" y="${y + 32}" width="${bw}" height="8" rx="4"/>`)
    for (const [v, cls] of segs) {
      if (!v || !n) continue
      const sw = (bw * v) / n
      parts.push(`<rect class="${cls}" x="${bx.toFixed(1)}" y="${y + 32}" width="${sw.toFixed(1)}" height="8"/>`)
      bx += sw
    }
    parts.push(`<text x="${PAD + 12}" y="${y + 58}" class="t-sm"><tspan class="good b">${ac.correct}</tspan><tspan class="mute"> right</tspan><tspan class="warn b" dx="14">${ac.incomplete}</tspan><tspan class="mute"> incomplete</tspan><tspan class="bad b" dx="14">${ac.wrong}</tspan><tspan class="mute"> wrong</tspan>${ac.cantTell ? `<tspan class="mute" dx="14">${ac.cantTell} unreadable</tspan>` : ''}</text>`)
    y += cardH + 10
  }

  // Level key.
  {
    const labels = ['seen', 'hints', 'cold', 'applies', 'traps']
    let lx = PAD + 2
    for (let i = 1; i <= 5; i++) {
      parts.push(`<rect class="l${i}" x="${lx}" y="${y + 2}" width="9" height="9" rx="2.5"/>`)
      parts.push(`<text x="${lx + 13}" y="${y + 10}" class="mute t-xs">${i} ${labels[i - 1]}</text>`)
      lx += 13 + ((labels[i - 1] ?? "").length + 2) * 5.6 + 12
    }
    y += 22
  }

  // Footer.
  const last = t.sessions[t.sessions.length - 1]
  if (last) {
    parts.push(`<text x="${PAD + 2}" y="${y + 10}" class="mute t-sm">${esc(cut(`Last session ${ago(last.date, now)}${last.app ? ` (${last.app})` : ''}: ${last.summary}`, 66))}</text>`)
    y += 18
  }
  parts.push(`<text x="${PAD + 2}" y="${y + 10}" class="faint t-xs">Updated ${esc(ago(t.updated, now))}</text>`)
  y += 18 + PAD

  // Legend under the footer.
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${y}">` +
    `<style>${STYLE}</style>` +
    parts.join('') +
    flash +
    `</svg>`

  const alt = `${t.course} mastery ${pct}%, ${ready} of ${chunks.length} chunks exam-ready, ${cd.big} ${cd.small}.`
  return { svg, alt, width: W, height: y }
}
