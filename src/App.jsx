import { useState, useEffect, useMemo } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import './App.css'
import FilterBar from './components/FilterBar'
import DeckGrid from './components/DeckGrid'
import Pagination from './components/Pagination'
import FavouritesView from './components/FavouritesView'
import PrivacyPolicy from './components/PrivacyPolicy'
import MetaView from './components/MetaView'
import ConversionView from './components/ConversionView'
import MetaTargetView from './components/MetaTargetView'
import DrawOddsView from './components/DrawOddsView'
import GoldfishView from './components/GoldfishView'
import LethalTrainerView from './components/LethalTrainerView'
import LegendsView from './components/LegendsView'
import LegendAnalysis from './components/LegendAnalysis'
import TournamentsView from './components/TournamentsView'
import TournamentDetail from './components/TournamentDetail'
import AboutView from './components/AboutView'
import ContactView from './components/ContactView'
import HistoryView from './components/HistoryView'
import TrendsView from './components/TrendsView'
import FieldSimulatorView from './components/FieldSimulatorView'
import useFavourites from './hooks/useFavourites'
import useTheme from './hooks/useTheme'
import useDeckCards from './hooks/useDeckCards'
import { placePercent } from './tournamentUtils'
import { normalizeDeckLegend } from './data/legendNames'
import { applyScope, latestMetaSet } from './data/scope'
import { DEFAULT_MIN_COVERAGE, eventCoverage } from './stats/coverage'

const SETTINGS_KEY = 'riftdecks_settings'

function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')
    return s && typeof s === 'object' ? s : {}
  } catch {
    return {}
  }
}

const RELEVANCE_LABELS = { 0: 'All Events', 1: 'Local / Casual', 2: 'Competitive' }

// Direction a column defaults to the first time it's chosen as the sort key.
const SORT_DEFAULT_DIR = {
  date: 'desc',
  legend: 'asc',
  tournament: 'asc',
  players: 'desc',
  placement: 'asc',
  placePct: 'asc',
  price: 'asc',
}

// Ascending "natural" comparison for a given sort field. Unknowns sort last.
function compareBySort(field, a, b) {
  switch (field) {
    case 'legend':
      return (a.legendName || '').localeCompare(b.legendName || '')
    case 'tournament':
      return (a.tournamentName || '').localeCompare(b.tournamentName || '')
    case 'players':
      return (a.totalPlayers ?? Infinity) - (b.totalPlayers ?? Infinity)
    case 'placement':
      return (a.standing ?? Infinity) - (b.standing ?? Infinity)
    case 'placePct':
      return (placePercent(a) ?? Infinity) - (placePercent(b) ?? Infinity)
    case 'price':
      return (a.price ?? Infinity) - (b.price ?? Infinity)
    case 'date':
    default:
      return (a.tournamentDate?.getTime() ?? 0) - (b.tournamentDate?.getTime() ?? 0)
  }
}


const PATH_TO_VIEW = {
  '/': 'main',
  '/meta': 'meta',
  '/conversion': 'conversion',
  '/metatarget': 'metatarget',
  '/trends': 'trends',
  '/simulator': 'simulator',
  '/draws': 'draws',
  '/goldfish': 'goldfish',
  '/lethal': 'lethal',
  '/legends': 'legends',
  '/tournaments': 'tournaments',
  '/history': 'history',
  '/favourites': 'favourites',
  '/privacy': 'privacy',
  '/about': 'about',
  '/contact': 'contact',
}

// Left-drawer navigation. `match` marks the item active for related sub-views
// (e.g. a single legend page keeps "Legends" highlighted).
const NAV_ITEMS = [
  {
    key: 'main',
    label: 'Home',
    match: (v) => v === 'main',
    icon: (
      <path d="M8.354 1.146a.5.5 0 0 0-.708 0l-6 6A.5.5 0 0 0 1.5 7.5v7a.5.5 0 0 0 .5.5h4.5a.5.5 0 0 0 .5-.5v-4h2v4a.5.5 0 0 0 .5.5H14a.5.5 0 0 0 .5-.5v-7a.5.5 0 0 0-.146-.354L13 5.793V2.5a.5.5 0 0 0-.5-.5h-1a.5.5 0 0 0-.5.5v1.293L8.354 1.146z" />
    ),
  },
  {
    key: 'meta',
    label: 'Meta',
    match: (v) => v === 'meta',
    icon: (
      <path d="M0 0h1v15h15v1H0V0zm14.817 3.113a.5.5 0 0 1 .07.704l-4.5 5.5a.5.5 0 0 1-.74.037L7.06 6.767l-3.656 5.027a.5.5 0 0 1-.808-.588l4-5.5a.5.5 0 0 1 .758-.06l2.609 2.61 4.15-5.073a.5.5 0 0 1 .704-.07z" />
    ),
  },
  {
    key: 'conversion',
    label: 'Conversion',
    match: (v) => v === 'conversion',
    icon: (
      <path d="M2 0a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V2a2 2 0 0 0-2-2H2zm.5 2a.5.5 0 0 1 .5.5v9a.5.5 0 0 1-1 0v-9a.5.5 0 0 1 .5-.5zm2 3a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0v-6a.5.5 0 0 1 .5-.5zm2-2a.5.5 0 0 1 .5.5v8a.5.5 0 0 1-1 0v-8a.5.5 0 0 1 .5-.5zm2 4a.5.5 0 0 1 .5.5v4a.5.5 0 0 1-1 0v-4a.5.5 0 0 1 .5-.5zm2-3a.5.5 0 0 1 .5.5v7a.5.5 0 0 1-1 0v-7a.5.5 0 0 1 .5-.5zm2 2a.5.5 0 0 1 .5.5v5a.5.5 0 0 1-1 0v-5a.5.5 0 0 1 .5-.5z" />
    ),
  },
  {
    key: 'metatarget',
    label: 'Meta Targeting',
    match: (v) => v === 'metatarget',
    icon: (
      <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16zm.5-11.5a.5.5 0 0 0-1 0v3.793L5.354 7.146a.5.5 0 1 0-.708.708l2.5 2.5a.5.5 0 0 0 .708 0l2.5-2.5a.5.5 0 0 0-.708-.708L8.5 8.293V4.5zM8 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z" />
    ),
  },
  {
    key: 'simulator',
    label: 'Field Simulator',
    match: (v) => v === 'simulator',
    icon: (
      <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zm0 1a6 6 0 1 1 0 12A6 6 0 0 1 8 2zm0 2a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0 1a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm0 1.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z" />
    ),
  },
  {
    key: 'trends',
    label: 'Trends',
    match: (v) => v === 'trends',
    icon: (
      <path d="M0 0h1v15h15v1H0V0zm10 3.5a.5.5 0 0 1 .5-.5h4a.5.5 0 0 1 .5.5v4a.5.5 0 0 1-1 0V4.9l-3.613 4.417a.5.5 0 0 1-.74.037L7.06 6.767l-3.656 5.027a.5.5 0 0 1-.808-.588l4-5.5a.5.5 0 0 1 .758-.06l2.609 2.61L13.445 4H10.5a.5.5 0 0 1-.5-.5z" />
    ),
  },
  {
    key: 'draws',
    label: 'Draw Odds',
    match: (v) => v === 'draws',
    icon: (
      <>
        <path d="M12 1a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1h8zM4 0a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V2a2 2 0 0 0-2-2H4z" />
        <path d="M4 2.5a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-.5.5h-7a.5.5 0 0 1-.5-.5v-2zM4.5 7a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1zm.5 2a.5.5 0 1 1-1 0 .5.5 0 0 1 1 0zM4.5 11a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1zM7 6.5a.5.5 0 1 1-1 0 .5.5 0 0 1 1 0zM7 9a.5.5 0 1 1-1 0 .5.5 0 0 1 1 0zm-.5 2a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1zM9 6.5a.5.5 0 1 1-1 0 .5.5 0 0 1 1 0zm2.5.5a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1zM9 9a.5.5 0 1 1-1 0 .5.5 0 0 1 1 0zm.5 2a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1z" />
      </>
    ),
  },
  {
    key: 'goldfish',
    label: 'Consistency',
    match: (v) => v === 'goldfish',
    icon: (
      <path d="M5 1a2 2 0 0 0-2 2v1.5a.5.5 0 0 0 .146.354l2.5 2.5a.5.5 0 0 1 0 .708l-2.5 2.5A.5.5 0 0 0 3 11.5V13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-1.5a.5.5 0 0 0-.146-.354l-2.5-2.5a.5.5 0 0 1 0-.708l2.5-2.5A.5.5 0 0 0 13 4.5V3a2 2 0 0 0-2-2H5zm6 1a1 1 0 0 1 1 1v1.293l-2.354 2.353a1.5 1.5 0 0 0 0 2.122L12 11.207V13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-1.793l2.354-2.353a1.5 1.5 0 0 0 0-2.122L4 4.293V3a1 1 0 0 1 1-1h6z" />
    ),
  },
  {
    key: 'lethal',
    label: 'Lethal Trainer',
    match: (v) => v === 'lethal',
    icon: (
      <path d="M8 1a.5.5 0 0 1 .5.5V3h1a.5.5 0 0 1 0 1h-1v1.05A5.5 5.5 0 1 1 7.5 5.05V4h-1a.5.5 0 0 1 0-1h1V1.5A.5.5 0 0 1 8 1zm0 5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zm0 1.5a.5.5 0 0 1 .5.5v2.79l1.85 1.86a.5.5 0 0 1-.7.7l-2-2A.5.5 0 0 1 7.5 11V8a.5.5 0 0 1 .5-.5z" />
    ),
  },
  {
    key: 'legends',
    label: 'Legends',
    match: (v) => v === 'legends' || v === 'legend',
    icon: (
      <path d="M3.5 2A1.5 1.5 0 0 0 2 3.5v9A1.5 1.5 0 0 0 3.5 14h9a1.5 1.5 0 0 0 1.5-1.5v-9A1.5 1.5 0 0 0 12.5 2h-9zM3 3.5a.5.5 0 0 1 .5-.5H8v10H3.5a.5.5 0 0 1-.5-.5v-9zM9 13V3h3.5a.5.5 0 0 1 .5.5v9a.5.5 0 0 1-.5.5H9z" />
    ),
  },
  {
    key: 'tournaments',
    label: 'Tournaments',
    match: (v) => v === 'tournaments' || v === 'tournament',
    icon: (
      <path d="M2.5.5A.5.5 0 0 1 3 0h10a.5.5 0 0 1 .5.5c0 .538-.012 1.05-.034 1.536a3 3 0 1 1-1.133 5.89c-.79 1.865-1.878 2.777-2.833 3.011v2.173l1.425.356c.194.048.377.135.537.255L13.3 15.1a.5.5 0 0 1-.3.9H3a.5.5 0 0 1-.3-.9l1.838-1.379c.16-.12.343-.207.537-.255L6.5 13.11v-2.173c-.955-.234-2.043-1.146-2.833-3.012a3 3 0 1 1-1.132-5.89A33.076 33.076 0 0 1 2.5.5zm.099 2.54a2 2 0 0 0 .72 3.935c-.333-1.05-.588-2.346-.72-3.935zm10.083 3.935a2 2 0 0 0 .72-3.935c-.133 1.59-.388 2.885-.72 3.935z" />
    ),
  },
  {
    key: 'history',
    label: 'My Decks',
    match: (v) => v === 'history',
    icon: (
      <path d="M2.5 2A1.5 1.5 0 0 0 1 3.5v9A1.5 1.5 0 0 0 2.5 14h11a1.5 1.5 0 0 0 1.5-1.5v-9A1.5 1.5 0 0 0 13.5 2h-11zM2 3.5a.5.5 0 0 1 .5-.5H5v10H2.5a.5.5 0 0 1-.5-.5v-9zm4 9.5V3h4.5a.5.5 0 0 1 .5.5v9a.5.5 0 0 1-.5.5H6zm6 0V3h1.5a.5.5 0 0 1 .5.5v9a.5.5 0 0 1-.5.5H12z" />
    ),
  },
  {
    key: 'favourites',
    label: 'Favourites',
    match: (v) => v === 'favourites',
    icon: (
      <path d="M3.612 15.443c-.386.198-.824-.149-.746-.592l.83-4.73L.173 6.765c-.329-.314-.158-.888.283-.95l4.898-.696L7.538.792c.197-.39.73-.39.927 0l2.184 4.327 4.898.696c.441.062.612.636.282.95l-3.522 3.356.83 4.73c.078.443-.36.79-.746.592L8 13.187l-4.389 2.256z" />
    ),
  },
]

export default function App() {
  const navigate = useNavigate()
  const location = useLocation()
  const legendSlug = location.pathname.startsWith('/legend/')
    ? decodeURIComponent(location.pathname.slice('/legend/'.length))
    : null
  const tournamentKeyParam = location.pathname.startsWith('/tournament/')
    ? decodeURIComponent(location.pathname.slice('/tournament/'.length))
    : null
  const view = legendSlug
    ? 'legend'
    : tournamentKeyParam
      ? 'tournament'
      : (PATH_TO_VIEW[location.pathname] ?? 'main')
  const goTo = (target) => navigate(target === 'main' ? '/' : `/${target}`)

  const [allDecks, setAllDecks] = useState([])
  const [scrapedAt, setScrapedAt] = useState(null)
  const [relevanceLabel, setRelevanceLabel] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const { favourites, toggleFavourite, isFavourite, importFavourites } = useFavourites()
  const { theme, toggleTheme } = useTheme()
  const deckCards = useDeckCards()

  // One filter/scope object shared by the deck browser and analytics pages.
  const [filters, setFilters] = useState(() => {
    const saved = loadSettings()
    return {
      legends: [],
      meta: null, // set to the newest set once data loads
      dateRange: '30d',
      region: 'all',
      maxPlacement: 0,
      maxPlacePct: 0,
      maxPrice: 0,
      // Global setting: share/conversion stats skip events below this coverage.
      minCoverage: typeof saved.minCoverage === 'number' ? saved.minCoverage : DEFAULT_MIN_COVERAGE,
      bestPerLegend: false,
      sortBy: 'date',
      sortDir: 'desc',
    }
  })
  // Deck-browser filter by legend variant (set from a legend page).
  const [variantFilter, setVariantFilter] = useState(null)

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...loadSettings(), minCoverage: filters.minCoverage }))
    } catch {
      // Storage unavailable (private mode) — the setting just won't persist.
    }
  }, [filters.minCoverage])

  const [pageSize, setPageSize] = useState(20)
  const [currentPage, setCurrentPage] = useState(1)
  const [menuOpen, setMenuOpen] = useState(false)

  // Load static JSON produced by the scrape script
  useEffect(() => {
    setLoading(true)
    setError(null)
    // no-cache: revalidate with the server so a same-day deploy is picked up.
    fetch(`/decks.json?d=${new Date().toISOString().slice(0, 10)}`, { cache: 'no-cache' })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then((data) => {
        // Parse tournament dates into Date objects
        const decks = (data.decks || []).map((d) =>
          normalizeDeckLegend({
            ...d,
            tournamentDate: d.tournamentDate ? new Date(d.tournamentDate + 'T00:00:00Z') : null,
            details: null,
          })
        )
        setAllDecks(decks)
        setScrapedAt(data.scrapedAt ? new Date(data.scrapedAt) : null)
        setRelevanceLabel(RELEVANCE_LABELS[data.relevance] ?? '')
      })
      .catch((err) => {
        setError(
          err.message.includes('404') || err.message.includes('HTTP 4')
            ? 'No data file found. Run "npm run scrape" first to fetch tournament data.'
            : `Failed to load data: ${err.message}`
        )
      })
      .finally(() => setLoading(false))
  }, [])

  // Unique legend options from loaded data — deduplicate by display name
  const legendOptions = useMemo(() => {
    const seen = new Set()
    const result = []
    for (const d of allDecks) {
      if (d.legendName && !seen.has(d.legendName)) {
        seen.add(d.legendName)
        result.push({ name: d.legendName })
      }
    }
    return result.sort((a, b) => a.name.localeCompare(b.name))
  }, [allDecks])

  // Max price in dataset (for slider ceiling)
  const maxPriceInData = useMemo(
    () => Math.ceil(Math.max(0, ...allDecks.map((d) => d.price ?? 0))),
    [allDecks]
  )

  // Unique meta/set options (e.g. "Vendetta", "Unleashed") from loaded data
  const metaOptions = useMemo(() => {
    const seen = new Set()
    for (const d of allDecks) {
      if (d.metaSet) seen.add(d.metaSet)
    }
    return [...seen].sort((a, b) => a.localeCompare(b))
  }, [allDecks])

  // Newest set in the data (e.g. Radiance as soon as its first events land).
  const latestSet = useMemo(() => latestMetaSet(allDecks), [allDecks])

  // Preselect the newest set once data loads. Falls back to "all" when the
  // data carries no set info, and keeps any valid user choice.
  useEffect(() => {
    if (!metaOptions.length) return
    setFilters((prev) => {
      if (prev.meta === 'all' || metaOptions.includes(prev.meta)) return prev
      const preferred = latestSet && metaOptions.includes(latestSet) ? latestSet : 'all'
      return prev.meta === preferred ? prev : { ...prev, meta: preferred }
    })
  }, [metaOptions, latestSet])

  // Filtered + sorted deck list
  const filteredDecks = useMemo(() => {
    // Coverage is a stats setting, not a browsing filter: the deck browser
    // still lists decks from low-coverage events.
    let result = applyScope(allDecks, metaOptions.length ? filters : { ...filters, meta: 'all' }, {
      skip: ['minCoverage'],
    })

    if (variantFilter) {
      result = result.filter((d) => variantFilter.deckIds.has(String(d.deckId)))
    }

    // Keep only each legend's single best-placed deck (tie-break: most recent).
    if (filters.bestPerLegend) {
      const best = new Map()
      for (const d of result) {
        const key = d.legendName || 'Unknown'
        const cur = best.get(key)
        if (
          !cur ||
          d.standing < cur.standing ||
          (d.standing === cur.standing &&
            (d.tournamentDate?.getTime() ?? 0) > (cur.tournamentDate?.getTime() ?? 0))
        ) {
          best.set(key, d)
        }
      }
      result = [...best.values()]
    }

    const dir = filters.sortDir === 'asc' ? 1 : -1
    result.sort((a, b) => {
      const c = compareBySort(filters.sortBy, a, b)
      if (c !== 0) return dir * c
      // Tie-break: most recent first.
      return (b.tournamentDate?.getTime() ?? 0) - (a.tournamentDate?.getTime() ?? 0)
    })

    // When specific legends are selected via the multiselect, cluster the decks
    // by legend so the list reads as grouped sections. Array.sort is stable, so
    // the chosen sort order is preserved within each legend group.
    if (filters.legends.length) {
      result.sort((a, b) => (a.legendName || '').localeCompare(b.legendName || ''))
    }

    return result
  }, [allDecks, filters, metaOptions, variantFilter])

  // Reset to the first page whenever the filters or page size change
  useEffect(() => {
    setCurrentPage(1)
  }, [filters, pageSize, variantFilter])

  const coverage = useMemo(() => eventCoverage(allDecks), [allDecks])

  // Most recent tournament date in the data (header "latest event").
  const latestEvent = useMemo(() => {
    let max = null
    for (const d of allDecks) if (d.tournamentDate && (!max || d.tournamentDate > max)) max = d.tournamentDate
    return max
  }, [allDecks])

  // Open the deck browser filtered to one legend variant.
  const showVariantDecks = (legendName, variant) => {
    setVariantFilter({ legendName, name: variant.name, deckIds: new Set(variant.deckIds) })
    setFilters((prev) => ({ ...prev, legends: [legendName] }))
    goTo('main')
  }

  // Open the Consistency simulator with a decklist preloaded.
  const simulateDeck = (text, deckDef = null) => navigate('/goldfish', { state: { importText: text, deckDef } })

  const analyticsProps = {
    allDecks,
    scope: filters,
    onScopeChange: (key, value) => setFilters((prev) => ({ ...prev, [key]: value })),
    legendOptions,
    metaOptions,
    coverage,
  }

  // Current page slice
  const paginatedDecks = useMemo(
    () => filteredDecks.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [filteredDecks, currentPage, pageSize]
  )

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
  }

  // Pick a sort column; clicking the active column flips its direction.
  const handleSort = (field) => {
    setFilters((prev) => ({
      ...prev,
      sortBy: field,
      sortDir:
        prev.sortBy === field
          ? prev.sortDir === 'asc'
            ? 'desc'
            : 'asc'
          : SORT_DEFAULT_DIR[field] ?? 'asc',
    }))
  }

  const fmtHeaderDate = (date, utc) =>
    date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      ...(utc ? { timeZone: 'UTC' } : {}),
    })
  const scrapedAtStr = scrapedAt ? fmtHeaderDate(scrapedAt, false) : null
  const latestEventStr = latestEvent ? fmtHeaderDate(latestEvent, true) : null

  return (
    <div className="app">
      <header className="app-header">
        <button
          type="button"
          className="app-menu-btn"
          onClick={() => setMenuOpen(true)}
          title="Open menu"
          aria-label="Open navigation menu"
          aria-expanded={menuOpen}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 16 16">
            <path fillRule="evenodd" d="M2.5 12a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5zm0-4a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5zm0-4a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5z" />
          </svg>
        </button>
        <button
          type="button"
          className="app-brand"
          onClick={() => goTo('main')}
          title="Back to home"
          aria-label="Back to home"
        >
          <img
            className="app-logo"
            src="https://riftdecks.com/img/logo4.png"
            alt="RiftDecks logo"
            onError={(e) => (e.target.style.display = 'none')}
          />
          <div>
            <h1>RiftDecks Browser</h1>
            <div className="app-header-sub">
              {scrapedAtStr
                ? `${relevanceLabel} tournaments · Updated ${scrapedAtStr}${
                    latestEventStr ? ` · latest event ${latestEventStr}` : ''
                  }`
                : 'Top tournament decks from riftdecks.com'}
            </div>
          </div>
        </button>
        <div className="app-header-actions">
          <button
            className="theme-toggle-btn"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            type="button"
          >
            {theme === 'dark' ? (
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                <path d="M8 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm0 1a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM8 0a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 0zm0 13a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 13zm8-5a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2a.5.5 0 0 1 .5.5zM3 8a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2A.5.5 0 0 1 3 8zm10.657-5.657a.5.5 0 0 1 0 .707l-1.414 1.415a.5.5 0 1 1-.707-.708l1.414-1.414a.5.5 0 0 1 .707 0zm-9.193 9.193a.5.5 0 0 1 0 .707L3.05 13.657a.5.5 0 0 1-.707-.707l1.414-1.414a.5.5 0 0 1 .707 0zm9.193 2.121a.5.5 0 0 1-.707 0l-1.414-1.414a.5.5 0 0 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .707zM4.464 4.465a.5.5 0 0 1-.707 0L2.343 3.05a.5.5 0 1 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .708z"/>
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                <path d="M6 .278a.768.768 0 0 1 .08.858 7.208 7.208 0 0 0-.878 3.46c0 4.021 3.278 7.277 7.318 7.277.527 0 1.04-.055 1.533-.16a.787.787 0 0 1 .81.316.733.733 0 0 1-.031.893A8.349 8.349 0 0 1 8.344 16C3.734 16 0 12.286 0 7.71 0 4.266 2.114 1.312 5.124.06A.752.752 0 0 1 6 .278z"/>
              </svg>
            )}
          </button>
        </div>
      </header>

      <div
        className={`side-drawer-backdrop${menuOpen ? ' side-drawer-backdrop--open' : ''}`}
        onClick={() => setMenuOpen(false)}
        aria-hidden="true"
      />
      <nav className={`side-drawer${menuOpen ? ' side-drawer--open' : ''}`} aria-hidden={!menuOpen}>
        <div className="side-drawer-head">
          <span className="side-drawer-title">Navigation</span>
          <button
            type="button"
            className="side-drawer-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16">
              <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708z" />
            </svg>
          </button>
        </div>
        <ul className="side-drawer-list">
          {NAV_ITEMS.map((item) => (
            <li key={item.key}>
              <button
                type="button"
                className={`drawer-nav-btn${item.match(view) ? ' drawer-nav-btn--active' : ''}`}
                onClick={() => {
                  goTo(item.key)
                  setMenuOpen(false)
                }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                  {item.icon}
                </svg>
                <span>{item.label}</span>
                {item.key === 'favourites' && favourites.size > 0 && (
                  <span className="fav-nav-badge">{favourites.size}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {view === 'favourites' ? (
        <FavouritesView
          allDecks={allDecks}
          favourites={favourites}
          onToggleFavourite={toggleFavourite}
          onImport={importFavourites}
        />
      ) : view === 'lethal' ? (
        <LethalTrainerView />
      ) : loading ? (
        <div className="app-status">Loading data…</div>
      ) : view === 'meta' ? (
        <MetaView {...analyticsProps} />
      ) : view === 'conversion' ? (
        <ConversionView {...analyticsProps} />
      ) : view === 'metatarget' ? (
        <MetaTargetView {...analyticsProps} />
      ) : view === 'simulator' ? (
        <FieldSimulatorView allDecks={allDecks} />
      ) : view === 'trends' ? (
        <TrendsView {...analyticsProps} deckCards={deckCards} />
      ) : view === 'draws' ? (
        <DrawOddsView />
      ) : view === 'goldfish' ? (
        <GoldfishView {...analyticsProps} deckCards={deckCards} />
      ) : view === 'legends' ? (
        <LegendsView {...analyticsProps} deckCards={deckCards} onOpen={(slug) => goTo(`legend/${slug}`)} />
      ) : view === 'legend' ? (
        <LegendAnalysis
          {...analyticsProps}
          deckCards={deckCards}
          slug={legendSlug}
          onBack={() => goTo('main')}
          onBackToList={() => goTo('legends')}
          onShowVariant={showVariantDecks}
          onSimulate={simulateDeck}
        />
      ) : view === 'tournaments' ? (
        <TournamentsView
          {...analyticsProps}
          onOpen={(key) => goTo(`tournament/${encodeURIComponent(key)}`)}
        />
      ) : view === 'tournament' ? (
        <TournamentDetail
          allDecks={allDecks}
          tournamentKey={tournamentKeyParam}
          isFavourite={isFavourite}
          onToggleFavourite={toggleFavourite}
          onBack={() => goTo('main')}
          onBackToList={() => goTo('tournaments')}
        />
      ) : view === 'history' ? (
        <HistoryView allDecks={allDecks} />
      ) : view === 'privacy' ? (
        <PrivacyPolicy onBack={() => goTo('main')} />
      ) : view === 'about' ? (
        <AboutView onBack={() => goTo('main')} />
      ) : view === 'contact' ? (
        <ContactView onBack={() => goTo('main')} />
      ) : (
        <>
          {!loading && !error && (
            <FilterBar
              filters={filters}
              onFilterChange={handleFilterChange}
              legendOptions={legendOptions}
              metaOptions={metaOptions}
              maxPriceInData={maxPriceInData}
            />
          )}

          {loading && <div className="app-status">Loading data…</div>}
          {error && <div className="app-status app-status--error">{error}</div>}

          {!loading && !error && (
            <>
              {variantFilter && (
                <div className="variant-chip">
                  Variant: <strong>{variantFilter.name}</strong> ({variantFilter.legendName.split(',')[0]},{' '}
                  {variantFilter.deckIds.size} decks)
                  <button type="button" onClick={() => setVariantFilter(null)} aria-label="Clear variant filter">
                    ×
                  </button>
                </div>
              )}
              {filteredDecks.length > 0 && (
                <div className="deck-count">
                  Showing {filteredDecks.length} deck{filteredDecks.length !== 1 ? 's' : ''}
                  {allDecks.length !== filteredDecks.length ? ` (filtered from ${allDecks.length})` : ''}
                </div>
              )}

              <DeckGrid
                decks={paginatedDecks}
                groupByLegend={filters.legends.length > 0}
                isFavourite={isFavourite}
                onToggleFavourite={toggleFavourite}
                sortBy={filters.sortBy}
                sortDir={filters.sortDir}
                onSort={handleSort}
                coverage={coverage}
                minCoverage={filters.minCoverage}
              />

              {filteredDecks.length > 0 && (
                <Pagination
                  currentPage={currentPage}
                  totalItems={filteredDecks.length}
                  pageSize={pageSize}
                  onPageChange={setCurrentPage}
                  onPageSizeChange={setPageSize}
                />
              )}

              {!filteredDecks.length && (
                <div className="app-status">
                  No decks match the current filters.{' '}
                  {filters.dateRange !== 'all' && 'Try expanding the date range.'}
                </div>
              )}
            </>
          )}
        </>
      )}

      <footer className="app-footer">
        <div className="footer-links">
          <button type="button" className="footer-link" onClick={() => goTo('about')}>
            About
          </button>
          <span className="footer-sep">·</span>
          <button type="button" className="footer-link" onClick={() => goTo('contact')}>
            Contact
          </button>
          <span className="footer-sep">·</span>
          <button type="button" className="footer-link" onClick={() => goTo('privacy')}>
            Privacy Policy
          </button>
          <span className="footer-sep">·</span>
          <span>
            Deck data from{' '}
            <a href="https://riftdecks.com" target="_blank" rel="noopener noreferrer">
              riftdecks.com
            </a>
          </span>
        </div>
        <p className="footer-disclaimer">
          This is an unofficial, fan-made site for informational purposes only. It is
          not affiliated with, endorsed by, or associated with{' '}
          <a href="https://riftdecks.com" target="_blank" rel="noopener noreferrer">
            riftDecks.com
          </a>{' '}
          or Riot Games. All deck data is publicly sourced and belongs to its
          respective owners.
        </p>
      </footer>
    </div>
  )
}
