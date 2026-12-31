import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '@/features/auth/AuthContext'
import type { Page } from '@/features/events/types'
import { listListings } from '@/features/listings/api'
import ListingTypeBadge from '@/features/listings/ListingTypeBadge'
import type { Listing } from '@/features/listings/types'
import { canCreateListings } from '@/features/listings/validation'
import { HttpError } from '@/lib/http'
import { Link } from '@/lib/router'
import '@/features/events/events.css'
import '@/features/clubs/clubs.css'
import '@/features/listings/listings.css'

const PAGE_SIZE = 20

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/Istanbul' }).format(new Date(iso))

/**
 * COD-24 (US-16): the open listings, newest first (AC-01), searched by keyword in the title or description (AC-02).
 * Closed listings are not shown (AC-03). Students and Club Managers also get "Create listing" (COD-23).
 */
function ListingList() {
  const { user } = useAuth()
  const canCreate = canCreateListings(user?.role)
  const [text, setText] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const [result, setResult] = useState<Page<Listing> | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Search as the student types (a short pause first, so not every key press is a request), from the first page.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(text.trim())
      setPage(0)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [text])

  useEffect(() => {
    let cancelled = false
    listListings(query, page, PAGE_SIZE)
      .then((found) => {
        if (cancelled) return
        setResult(found)
        setError(null)
      })
      .catch((e) => !cancelled && setError(e instanceof HttpError ? e.message : 'Could not load listings.'))
    return () => {
      cancelled = true
    }
  }, [query, page])

  function handleSearch(event: FormEvent) {
    event.preventDefault()
    setQuery(text.trim())
    setPage(0)
  }

  const first = result && result.totalElements > 0 ? result.page * result.size + 1 : 0
  const last = result ? Math.min((result.page + 1) * result.size, result.totalElements) : 0

  return (
    <div className="events">
      <header className="events-header">
        <div>
          <p className="events-kicker" lang="en">Second-hand, lost and found</p>
          <h1 className="events-title">Listings</h1>
          <p className="events-sub">Find second-hand items, or your lost belongings.</p>
        </div>
        {canCreate && <Link to="/listings/new" className="button primary">+ Create listing</Link>}
      </header>

      <form className="listing-search" role="search" onSubmit={handleSearch}>
        <label>
          Search listings
          <input
            type="search"
            value={text}
            maxLength={100}
            onChange={(e) => setText(e.target.value)}
            placeholder="e.g. umbrella or calculus book"
          />
        </label>
        <button type="submit" className="button">Search</button>
      </form>

      {error && <p className="form-alert" role="alert">{error}</p>}

      {!result && !error && <p className="events-empty">Loading listings…</p>}
      {result && result.content.length === 0 && (
        <p className="events-empty">
          {query ? `No open listing matches “${query}”.` : 'There are no open listings yet.'}
          {!query && canCreate && ' Create the first one with “Create listing”.'}
        </p>
      )}
      {result && result.content.length > 0 && (
        <>
          <p className="listing-summary" aria-live="polite">
            Showing {first}–{last} of {result.totalElements} {result.totalElements === 1 ? 'listing' : 'listings'}
          </p>
          <ul className="club-list">
            {result.content.map((listing) => (
              <li key={listing.id} className="club-card listing-card">
                <span className="club-avatar" aria-hidden="true">
                  {listing.title.trim()[0]?.toLocaleUpperCase('tr-TR')}
                </span>
                <div className="club-body">
                  <ListingTypeBadge type={listing.type} />
                  <h2 className="club-name">
                    <Link to={`/listings/${listing.id}`} className="listing-link">{listing.title}</Link>
                  </h2>
                  <p className="club-description">{listing.description}</p>
                  <p className="club-manager">
                    <span className="muted">Posted by </span>
                    <strong>{listing.ownerName}</strong>
                    <span className="muted"> · <time dateTime={listing.createdAt}>{formatDate(listing.createdAt)}</time></span>
                  </p>
                </div>
              </li>
            ))}
          </ul>
          {result.totalPages > 1 && (
            <nav className="listing-pager" aria-label="Pages">
              <button type="button" className="button" disabled={page === 0} onClick={() => setPage(page - 1)}>
                ‹ Previous
              </button>
              <span className="muted">Page {page + 1} of {result.totalPages}</span>
              <button
                type="button"
                className="button"
                disabled={page + 1 >= result.totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next ›
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  )
}

export default ListingList
