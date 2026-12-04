import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Chunk, Loaded, Tracker } from '../types'
import { DOTS_H, DOTS_W, bestStreak, buildSvg, latestCheck, streak, streakDotsSvg, streakSvg } from './dashboard.ts'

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

// Effects for each graded answer. lastSeen is the newest answer already announced; null until
// the first read, so opening the panel never replays an old answer.
let lastSeen: string | null = null
let studyFolder = false

async function announce($: any, t: Tracker): Promise<void> {
  const latest = latestCheck(t)
  const key = latest ? `${latest.chunk.id}|${latest.check.date}|${latest.check.result}` : ''
  if (lastSeen === null || !latest) {
    lastSeen = key
    return
  }
  if (key === lastSeen) return
  lastSeen = key
  const r = latest.check.result
  const s = streak(t)
  if (r === 'pass') {
    if (s >= 10 && s % 5 === 0) {
      // 10 in a row, then every 5 after: the big one.
      $.ui.toast(`🔥 ${s} IN A ROW 🔥`, { timeoutMs: 5000 })
      void $.audio.play({ asset: 'sounds/fanfare.wav' }).catch(() => {})
    } else {
      $.ui.toast('✓ Correct', { timeoutMs: 2500 })
      void $.audio.play({ asset: 'sounds/correct.wav' }).catch(() => {})
    }
  } else if (r === 'miss') {
    $.ui.toast(`✗ Missed  ·  ${latest.chunk.name}`, { timeoutMs: 3000 })
    void $.audio.play({ asset: 'sounds/miss.wav' }).catch(() => {})
  } else {
    $.ui.toast(`◐ Partly right  ·  ${latest.chunk.name}`, { timeoutMs: 3000 })
    void $.audio.play({ asset: 'sounds/partial.wav' }).catch(() => {})
  }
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
    await announce($, data)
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
    studyFolder = e.cwd.replace(/\\/g, '/').includes('__CWD_MATCH__')
    if (studyFolder) void $.ui.open({ id: PANE, title: TITLE })

    return next(e)
  })

  // Claude Code's guessed next reply would give drill answers away: hide it in study sessions.
  on('prompt.suggest', ($, e, next) =>
    studyFolder && e.origin.kind === 'suggestion' ? { isShown: false } : next(e),
  )

  // Streak counter above the prompt box: 10 small circles that fill one per correct answer,
  // then the 10-in-a-row banner.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (!studyFolder || e.props.hasSurvey) return next(e)
    const t = (await read($, loaded)).data
    if (!t) return next(e)
    const s = streak(t)
    const best = bestStreak(t)
    if (e.surface === 'terminal') {
      const { Text } = $.ui.resolve(e)
      const n = Math.min(s, 10)
      return (
        <Text dimColor>
          <Text color="success">{'●'.repeat(n)}</Text>
          {'○'.repeat(10 - n)}  {s >= 10 ? `🔥 ${s} in a row` : ''}  best {best}
        </Text>
      )
    }
    const { Svg } = $.ui.resolve(e)
    if (s >= 10) return <Svg source={streakSvg(s, best)} alt={`${s} in a row, best ${best}`} />
    const latest = latestCheck(t)
    const now = await $.clock.now()
    const fresh = !!latest && latest.check.result === 'pass' && now - Date.parse(latest.check.date) < 30_000
    return <Svg source={streakDotsSvg(s, best, fresh)} alt={`Streak ${s} of 10, best ${best}`} width={DOTS_W} height={DOTS_H} />
  })

  // Drill guard. While a drill question is open (tracker.json "current"), every turn must write
  // tracker.json: a graded answer, a hint, or closing the drill. If a turn tries to end without
  // writing it, Claude is sent back once with the reason; a second miss shows a warning instead.
  // Only turns started by the student's own typed message are checked, not app notices.
  let turnStartMtime = 0
  let guardThisTurn = false
  on('turn.start', async ($, e, next) => {
    guardThisTurn = studyFolder && e.agentId === undefined && e.text.trim() !== ''
    if (guardThisTurn) {
      try {
        turnStartMtime = (await $.fs.stat(FILE)).mtimeMs
      } catch {
        turnStartMtime = 0
      }
    }
    return next(e)
  })

  on('classic.Stop', async ($, e, next) => {
    if (!studyFolder || !guardThisTurn) return next(e)
    try {
      const st = await $.fs.stat(FILE)
      const t = JSON.parse(await $.fs.read(FILE)) as Tracker
      if (t.current && st.mtimeMs <= turnStartMtime) {
        if (e.stop_hook_active) {
          $.ui.toast('⚠ Nothing was saved to the tracker this turn', { timeoutMs: 6000 })
          return next(e)
        }
        return {
          block:
            'Drill guard: a drill question is open (tracker.json "current") but tracker.json was not ' +
            'written this turn. Before you finish, follow TUTOR.md "Every turn of a drill": if the ' +
            'student answered, grade it and log the check (right only after a hint = "partial"); if ' +
            'you gave a hint or asked a narrower question, add 1 to current.hints; if you asked a new ' +
            'question, set current to it; if the drill is paused or over, set current to null. Read ' +
            'the file fresh, write it, then end the turn.',
        }
      }
    } catch {
      // An unreadable tracker never traps the turn.
    }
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
