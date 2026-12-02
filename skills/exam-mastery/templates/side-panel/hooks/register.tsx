import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Chunk, Loaded, Tracker } from '../types'
import { buildSvg } from './dashboard.ts'

const PANE = '__PLUGIN__-pane'
const TITLE = '__COURSE__ mastery'
const FILE =
  '__TRACKER_PATH__'

const loaded = atom(
  { plugin: '__PLUGIN__', key: 'loaded' } as const,
  { data: null, error: null, mtime: 0, readAt: 0 } as Loaded,
  { shape: 'loaded-1' },
)

const BAR_FULL = '█'
const BAR_EMPTY = '░'

function bar(level: number): string {
  const n = Math.max(0, Math.min(5, Math.round(level)))
  return BAR_FULL.repeat(n) + BAR_EMPTY.repeat(5 - n)
}

function levelColor(level: number): string {
  if (level >= 5) return 'suggestion'
  if (level >= 4) return 'success'
  if (level >= 3) return 'warning'
  if (level >= 1) return 'error'
  return 'inactive'
}

function countdown(examIso: string, now: number): string {
  const ms = Date.parse(examIso) - now
  if (!Number.isFinite(ms)) return ''
  if (ms <= 0) return 'exam time'
  const h = Math.floor(ms / 3_600_000)
  const d = Math.floor(h / 24)
  return d > 0 ? `${d}d ${h % 24}h left` : `${h}h left`
}

function ago(iso: string | null | undefined, now: number): string {
  if (!iso) return 'never'
  const ms = now - Date.parse(iso)
  if (!Number.isFinite(ms)) return iso
  const m = Math.floor(ms / 60_000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

async function refresh($: any, force = false): Promise<void> {
  try {
    const st = await $.fs.stat(FILE)
    const prev = await read($, loaded)
    if (!force && st.mtimeMs === prev.mtime && prev.error === null) return
    const text = await $.fs.read(FILE)
    const data = JSON.parse(text) as Tracker
    const readAt = await $.clock.now()
    await update($, loaded, () => ({ data, error: null, mtime: st.mtimeMs, readAt }))
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    await update($, loaded, prev => ({ ...prev, error: msg }))
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: '__COMMAND__',
      description: 'Open the __COURSE__ mastery side panel',
    })
    await refresh($, true)
    $.clock.every(2000, () => {
      void refresh($)
    })
    if (e.cwd.replace(/\\/g, '/').includes('__CWD_MATCH__')) void $.ui.open({ id: PANE, title: TITLE })

    return next(e)
  })

  on('command.run', { command: '__COMMAND__' }, async $ => {
    await refresh($, true)
    await $.ui.open({ id: PANE, title: TITLE })

    return { text: '__COURSE__ mastery panel opened.' }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const state = await read($, loaded)
    const now = await $.clock.now()
    const t = state.data

    if (t && e.surface !== 'terminal') {
      const { Svg } = $.ui.resolve(e)
      const { svg, alt } = buildSvg(t, now)
      return <Svg source={svg} alt={alt} />
    }

    const { Box, Text, Progress } = $.ui.resolve(e)

    if (!t) {
      return (
        <Box flexDirection="column">
          <Text color="warning">Tracker file not readable yet.</Text>
          <Text dimColor>{FILE}</Text>
          {state.error && <Text dimColor>{state.error}</Text>}
        </Box>
      )
    }

    const chunks: Chunk[] = t.units.flatMap(u => u.chunks)
    const total = chunks.reduce((s, c) => s + (c.level || 0), 0)
    const max = chunks.length * 5
    const ready = chunks.filter(c => c.level >= 4).length
    const started = chunks.filter(c => c.level >= 1).length
    const focus = chunks.find(c => c.id === t.focus)
    const watch = chunks
      .filter(c => c.weaknesses.length > 0)
      .sort((a, b) => a.level - b.level || b.weaknesses.length - a.weaknesses.length)
      .slice(0, 6)
    const last = t.sessions[t.sessions.length - 1]
    const ac = t.answerCheck

    return (
      <Box flexDirection="column" gap={1}>
        <Box flexDirection="column">
          <Text bold>{t.examLabel ?? 'Final'}  ·  {countdown(t.exam, now)}</Text>
          <Progress
            label="Overall mastery"
            value={total}
            max={max}
            valueText={`${Math.round((100 * total) / max)}%  ·  ${ready}/${chunks.length} exam-ready  ·  ${started} started`}
            color="success"
          />
          {focus && (
            <Text>
              <Text color="claude">Now: </Text>
              {focus.name} <Text dimColor>({focus.rules})</Text>
            </Text>
          )}
        </Box>

        {t.units.map(u => {
          const uTotal = u.chunks.reduce((s, c) => s + (c.level || 0), 0)
          const uMax = u.chunks.length * 5
          return (
            <Box flexDirection="column">
              <Text bold>
                {u.name} <Text dimColor>{Math.round((100 * uTotal) / uMax)}%</Text>
              </Text>
              {u.chunks.map(c => (
                <Text wrap="truncate-end">
                  <Text color={levelColor(c.level)}>{bar(c.level)}</Text>
                  <Text dimColor> {c.level}/5 </Text>
                  <Text bold={c.id === t.focus}>{c.name}</Text>
                  {c.weaknesses.length > 0 && (
                    <Text color="warning"> ! {c.weaknesses.length}</Text>
                  )}
                  {c.id === t.focus && <Text color="claude">  ◀</Text>}
                </Text>
              ))}
            </Box>
          )
        })}

        {watch.length > 0 && (
          <Box flexDirection="column">
            <Text bold>Watch list</Text>
            {watch.map(c => (
              <Text wrap="truncate-end">
                <Text color={levelColor(c.level)}>{c.name}</Text>
                <Text dimColor>: {c.weaknesses[c.weaknesses.length - 1] ?? ""}</Text>
              </Text>
            ))}
          </Box>
        )}

        {ac && (
          <Box flexDirection="column">
            <Text bold>Your handout answers, checked</Text>
            <Text>
              <Text color="success">{ac.correct} right</Text>
              {'  ·  '}
              <Text color="warning">{ac.incomplete} incomplete</Text>
              {'  ·  '}
              <Text color="error">{ac.wrong} wrong</Text>
              {ac.cantTell > 0 && <Text dimColor>{'  ·  '}{ac.cantTell} unreadable</Text>}
            </Text>
          </Box>
        )}

        <Box flexDirection="column">
          {last && (
            <Text dimColor wrap="truncate-end">
              Last session {ago(last.date, now)}{last.app ? ` (${last.app})` : ''}: {last.summary}
            </Text>
          )}
          <Text dimColor>
            Updated {ago(t.updated, now)}
            {state.error ? `  ·  last read failed: ${state.error}` : ''}
          </Text>
        </Box>
      </Box>
    )
  })
}
