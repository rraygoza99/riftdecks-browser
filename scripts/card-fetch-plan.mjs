// Decide which uncached deck pages to fetch for the card analysis.
//
// The fetch budget is shared fairly across legends: each pick goes to the
// legend with the fewest card lists so far (cached + already queued), ties to
// the more-played legend. A legend with no lists is therefore served before
// any legend that already has some, and a capped batch spreads across every
// legend instead of being spent on the most-played few.

/**
 * @param {Array<[string, Array<object>]>} ordered  [legendName, candidates] pairs, most-played
 *   legend first; each candidate list is in preferred fetch order.
 * @param {(deck: object) => boolean} isCached  true when a deck's card list is already cached
 * @param {object} opts
 * @param {number} opts.budget        max new deck pages to fetch
 * @param {number} [opts.perLegend]   target lists per legend (Infinity = no cap)
 * @returns {object[]} decks to fetch, in fetch order
 */
export function planCardFetches(ordered, isCached, { budget, perLegend = Infinity }) {
  const states = ordered.map(([legend, candidates], rank) => ({
    legend,
    rank,
    have: candidates.filter(isCached).length,
    queue: candidates.filter((d) => !isCached(d)),
    next: 0,
  }))
  const toFetch = []
  const queued = new Set()
  while (toFetch.length < budget) {
    let pick = null
    for (const s of states) {
      if (s.next >= s.queue.length || s.have >= perLegend) continue
      if (!pick || s.have < pick.have || (s.have === pick.have && s.rank < pick.rank)) pick = s
    }
    if (!pick) break
    const deck = pick.queue[pick.next++]
    if (queued.has(deck.deckId)) continue
    queued.add(deck.deckId)
    toFetch.push(deck)
    pick.have += 1
  }
  return toFetch
}
