import { expect, it } from 'vitest'
import { commandFor, demo, fresh, resolve, publishedLevel, queryText } from '../src/engine'
it('rehearses five reads and removes the decoy exactly once', () => {
  let s = fresh(demo)
  expect(resolve(s, demo, 'drop')).toBeUndefined()
  for (const [i, key] of [2, 1, 3, 2, 1].entries()) {
    const r = resolve(s, demo, s.choices[key - 1])!
    expect(r.kind).toBe('hit')
    expect(r.to).toEqual([demo.turns[i + 1]?.host ?? 901])
    expect(r.next.choices.every((id) => !s.choices.includes(id))).toBe(true)
    s = r.next
  }
  expect(s.phase).toBe('contained')
  expect(s.tables.length).toBe(6)
  const won = resolve(s, demo, 'drop')!.next
  expect(won.phase).toBe('won')
  expect(won.tables.map((t) => t.name)).toEqual([
    'users',
    'orders',
    'events',
    'sessions',
    'inventory',
  ])
  expect(resolve(won, demo, 'drop')).toBeUndefined()
})
it('spends a miss only in its turn and allows an infected row to be read', () => {
  let s = resolve(fresh(demo), demo, 103)!.next
  expect(s.corrupted).toEqual([101, 203])
  expect(s.turn).toBe(0)
  expect(s.choices.indexOf(102)).not.toBe(fresh(demo).choices.indexOf(102))
  expect(s.choices.filter((id) => fresh(demo).choices.includes(id))).toEqual([102])
  expect(resolve(s, demo, 103)).toBeUndefined()
  expect(resolve(s, demo, 901)).toBeUndefined()
  s = resolve(s, demo, 102)!.next
  expect(s.spent).toEqual([])
  expect(resolve(s, demo, 302)?.kind).toBe('miss')
})
it('ends after three distinct misses and resets cleanly', () => {
  let s = fresh(demo)
  for (const id of [103, 101, 102, 302]) s = resolve(s, demo, id)!.next
  expect(s.phase).toBe('lost')
  expect(s.corrupted).toEqual([101, 203, 103, 302, 102, 201])
  expect(resolve(s, demo, 201)).toBeUndefined()
  expect(fresh(demo).corrupted).toEqual([])
})
it('rejects changed routes and accepts published row values', () => {
  const l = structuredClone(demo)
  l.tables[0].rows[0].value = 'orbit'
  expect(publishedLevel(l)).toEqual(l)
  l.turns[0].choices.reverse()
  expect(publishedLevel(l)).toBeUndefined()
})

it('reads unique field values and follows visible foreign keys in later turns', () => {
  expect(queryText(commandFor(demo, 1, 201))).toBe("SELECT * FROM orders WHERE item = 'crystal';")
  expect(queryText(commandFor(demo, 3, 202))).toBe(
    'SELECT * FROM orders WHERE id = (SELECT order_id FROM inventory WHERE id = 502);',
  )
  expect(queryText(commandFor(demo, 3, 202, [502]))).toBe(
    "SELECT * FROM orders WHERE item = 'potion';",
  )
  expect(queryText(commandFor(demo, 3, 202, [202]))).toBe('SELECT * FROM orders WHERE id = 202;')
  expect(queryText(commandFor(demo, 2, 401))).toBe('SELECT * FROM sessions WHERE id = 401;')
})
