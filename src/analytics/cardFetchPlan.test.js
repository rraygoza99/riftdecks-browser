import { test } from 'node:test'
import assert from 'node:assert/strict'
import { planCardFetches } from '../../scripts/card-fetch-plan.mjs'

const decks = (legend, n) => Array.from({ length: n }, (_, i) => ({ deckId: `${legend}-${i}`, legend }))
const count = (plan) => plan.reduce((m, d) => ({ ...m, [d.legend]: (m[d.legend] || 0) + 1 }), {})

test('a small budget reaches every legend instead of the most-played few', () => {
  const ordered = [['Big', decks('Big', 200)], ['Mid', decks('Mid', 50)], ['Small', decks('Small', 5)]]
  const plan = planCardFetches(ordered, () => false, { budget: 9 })
  assert.deepEqual(count(plan), { Big: 3, Mid: 3, Small: 3 })
})

test('legends with fewer cached lists are served first', () => {
  const big = decks('Big', 100)
  const cached = new Set(big.slice(0, 50).map((d) => d.deckId)) // Big already has 50
  const ordered = [['Big', big], ['New', decks('New', 100)]]
  const plan = planCardFetches(ordered, (d) => cached.has(d.deckId), { budget: 60 })
  // New fills up to Big's 50, then they alternate: 55 New + 5 Big.
  assert.deepEqual(count(plan), { New: 55, Big: 5 })
  assert.ok(plan.every((d) => !cached.has(d.deckId)))
  assert.equal(plan[0].legend, 'New')
})

test('legends that run out of candidates hand their share to the rest', () => {
  const ordered = [['Big', decks('Big', 100)], ['Tiny', decks('Tiny', 2)]]
  const plan = planCardFetches(ordered, () => false, { budget: 10 })
  assert.deepEqual(count(plan), { Big: 8, Tiny: 2 })
})

test('perLegend caps each legend and the budget caps the total', () => {
  const ordered = [['A', decks('A', 20)], ['B', decks('B', 20)]]
  assert.deepEqual(count(planCardFetches(ordered, () => false, { budget: 100, perLegend: 4 })), { A: 4, B: 4 })
  assert.equal(planCardFetches(ordered, () => false, { budget: 7 }).length, 7)
  assert.equal(planCardFetches(ordered, () => true, { budget: 7 }).length, 0)
  // Candidate order within a legend is preserved.
  assert.deepEqual(planCardFetches([['A', decks('A', 5)]], () => false, { budget: 2 }).map((d) => d.deckId), ['A-0', 'A-1'])
})
