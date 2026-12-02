export type Check = { date: string; mode: string; result: string; note?: string }
export type Chunk = {
  id: string; name: string; fullName?: string; cite?: string; rules: string; class?: number; level: number
  lastTested: string | null; strengths: string[]; weaknesses: string[]; checks: Check[]
}
export type Unit = { name: string; chunks: Chunk[] }
export type Session = { date: string; app?: string; summary: string }
export type AnswerCheck = { correct: number; incomplete: number; wrong: number; cantTell: number; report?: string } | null
export type Current = { item: string; chunk: string; askedAt: string; hints: number }
export type Tracker = {
  course: string; exam: string; examLabel?: string; updated: string; focus: string | null
  units: Unit[]; answerCheck: AnswerCheck; sessions: Session[]
  current?: Current | null
}
export type Loaded = { data: Tracker | null; error: string | null; mtime: number; readAt: number }

declare module 'claude-code' {
  interface PluginState {
    '__PLUGIN__': { loaded: Shaped<Loaded> }
  }
}
