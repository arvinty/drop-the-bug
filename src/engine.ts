import bundled from './level.json'

export type TableName = 'users' | 'orders' | 'events' | 'virus_decoy' | 'sessions' | 'inventory'
export type Row = { id: number; value: string; status: string }
export type Table = { name: TableName; columns: string[]; rows: Row[] }
export type Level = {
  version: number
  tables: Table[]
  turns: { host: number; choices: number[] }[]
  decoy: number
  corruption: number[][]
}
export const demo = bundled as Level

// Pin the demo's rehearsed mechanics. Published data can customize the board's cell values.
export function publishedLevel(raw: unknown): Level | undefined {
  if (!raw || typeof raw !== 'object') return
  const l = raw as Level
  if (
    l.version !== demo.version ||
    l.decoy !== demo.decoy ||
    !Array.isArray(l.turns) ||
    l.turns.length !== 5 ||
    !l.turns.every(
      (t, i) =>
        t?.host === demo.turns[i].host &&
        JSON.stringify(t.choices) === JSON.stringify(demo.turns[i].choices),
    ) ||
    JSON.stringify(l.corruption) !== JSON.stringify(demo.corruption) ||
    !Array.isArray(l.tables) ||
    l.tables.length !== demo.tables.length
  )
    return
  const short = (v: unknown) => typeof v === 'string' && v.trim().length > 0 && v.length <= 12
  if (
    l.tables.every(
      (t, i) =>
        t?.name === demo.tables[i].name &&
        Array.isArray(t.columns) &&
        t.columns.length === 2 &&
        t.columns.every(short) &&
        Array.isArray(t.rows) &&
        t.rows.length === 3 &&
        t.rows.every(
          (r, j) =>
            r?.id === demo.tables[i].rows[j].id &&
            short(r.value) &&
            short(r.status) &&
            (t.name !== 'virus_decoy' || r.status === 'bait'),
        ),
    )
  )
    return l
}
export type Phase = 'intro' | 'tutorial' | 'playing' | 'contained' | 'won' | 'lost'
export type Run = {
  phase: Phase
  turn: number
  misses: number
  spent: number[]
  choices: number[]
  tables: Table[]
  corrupted: number[]
}
export const fresh = (level: Level, phase: Phase = 'playing'): Run => ({
  phase,
  turn: 0,
  misses: 0,
  spent: [],
  choices: level.turns[0].choices,
  tables: level.tables,
  corrupted: [],
})
export function tableOf(level: Level, id: number) {
  return level.tables.find((t) => t.rows.some((r) => r.id === id))!.name
}
export const sql = (l: Level, id: number) =>
  'SELECT * FROM ' + tableOf(l, id) + ' WHERE id = ' + id + ';'
export type Resolution = {
  kind: 'hit' | 'miss' | 'drop'
  from: number
  target: number
  to: number[]
  next: Run
}
export function resolve(s: Run, l: Level, action: number | 'drop'): Resolution | undefined {
  if (action === 'drop') {
    if (s.phase !== 'contained') return
    return {
      kind: 'drop',
      from: l.decoy,
      target: l.decoy,
      to: [],
      next: {
        ...s,
        phase: 'won',
        corrupted: [],
        tables: s.tables.filter((t) => t.name !== 'virus_decoy'),
      },
    }
  }
  if (s.phase !== 'playing') return
  const { host } = l.turns[s.turn]
  const { choices } = s
  if (!choices.includes(action) || s.spent.includes(action)) return
  if (action === host) {
    const turn = s.turn + 1
    return {
      kind: 'hit',
      from: host,
      target: action,
      to: [l.turns[turn]?.host ?? l.decoy],
      next: {
        ...s,
        turn,
        spent: [],
        choices: l.turns[turn]?.choices ?? [],
        phase: turn === l.turns.length ? 'contained' : 'playing',
      },
    }
  }
  const to = l.corruption[s.misses]
  const misses = s.misses + 1
  const replacement = l.tables
    .flatMap((table) => table.rows)
    .find((row) => !choices.includes(row.id) && !s.spent.includes(row.id) && row.id < l.decoy)?.id
  const refreshed = [...choices.slice(1), choices[0]].map((id) =>
    id === action && replacement ? replacement : id,
  )
  return {
    kind: 'miss',
    from: host,
    target: action,
    to,
    next: {
      ...s,
      misses,
      choices: refreshed,
      spent: [...s.spent, action],
      corrupted: [...s.corrupted, ...to],
      phase: misses === l.corruption.length ? 'lost' : 'playing',
    },
  }
}
