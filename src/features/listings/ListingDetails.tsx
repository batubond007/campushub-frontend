import { useEffect, useState } from 'react'
import ConfirmDialog from '@/components/ConfirmDialog'
import { closeListing, getListing } from '@/features/listings/api'
import ListingTypeBadge from '@/features/listings/ListingTypeBadge'
import type { ListingDetail } from '@/features/listings/types'
import { LISTING_TYPE_LABELS } from '@/features/listings/validation'
import { HttpError } from '@/lib/http'
import { getQueryParam, Link } from '@/lib/router'
import '@/features/events/events.css'
import '@/features/listings/listings.css'

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul' })
    .format(new Date(iso))

/**
 * COD-23 (US-15): one listing's page; every signed-in user can open it. The owner lands here after creating it and
 * is the only one who gets "Close listing" (AC-02). A closed listing still opens and says that it is closed.
 */
function ListingDetails({ id }: { id: string }) {
  const [listing, setListing] = useState<ListingDetail | null>(null)
  const [error, setError] = useState<{ status: number; message: string } | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [closing, setClosing] = useState(false)
  const [closeError, setCloseError] = useState<string | null>(null)
  const [justClosed, setJustClosed] = useState(false)

  // /listings/:id?created=1 is opened right after creating the listing: show the message once, then tidy the
  // address so a reload does not show it again.
  const [created] = useState(() => getQueryParam('created') === '1')
  useEffect(() => {
    if (created) window.history.replaceState(null, '', `/listings/${id}`)
  }, [created, id])

  useEffect(() => {
    let cancelled = false
    getListing(id)
      .then((result) => !cancelled && setListing(result))
      .catch((e) => {
        if (cancelled) return
        setError(e instanceof HttpError ? { status: e.status, message: e.message } : { status: 0, message: 'Could not load this listing.' })
      })
    return () => {
      cancelled = true
    }
  }, [id])

  async function handleClose() {
    if (!listing) return
    setClosing(true)
    setCloseError(null)
    try {
      setListing(await closeListing(listing.id))
      setJustClosed(true)
      setConfirming(false)
    } catch (e) {
      setCloseError(e instanceof HttpError ? e.message : 'Could not close this listing. Please try again.')
    } finally {
      setClosing(false)
    }
  }

  if (error) {
    return (
      <div className="event-detail">
        <Link to="/listings" className="back-link">← All listings</Link>
        <div className="events-empty" role="alert">
          <h1 className="event-detail-missing">{error.status === 404 ? 'Listing not found' : 'Something went wrong'}</h1>
          <p>{error.message}</p>
        </div>
      </div>
    )
  }

  if (!listing) {
    return (
      <div className="event-detail">
        <p className="events-empty">Loading listing…</p>
      </div>
    )
  }

  return (
    <article className="event-detail">
      <Link to="/listings" className="back-link">← All listings</Link>

      <header className="event-detail-header">
        <div className="event-detail-heading">
          <div className="event-badges">
            <ListingTypeBadge type={listing.type} />
            {listing.closed && <span className="event-badge ended">Closed</span>}
          </div>
          <h1 className="event-detail-title">{listing.title}</h1>
          <p className="event-detail-organizer">Posted by {listing.ownerName}</p>
        </div>
        {listing.mine && !listing.closed && (
          <div className="event-admin-actions">
            <button type="button" className="button danger" onClick={() => setConfirming(true)} disabled={confirming}>
              Close listing
            </button>
          </div>
        )}
      </header>

      {created && !justClosed && (
        <p className="form-success" role="status">Your listing was created. Other students can find it in the list.</p>
      )}
      {justClosed && (
        <p className="form-success" role="status">Your listing is closed. It is no longer shown in the list.</p>
      )}
      {listing.closed && !justClosed && (
        <p className="events-empty">This listing is closed{listing.mine ? '' : ' by its owner'}.</p>
      )}

      <div className="event-detail-grid">
        <section className="event-detail-card" aria-labelledby="about-title">
          <h2 id="about-title">About this listing</h2>
          <div className="event-detail-description">
            {listing.description.split(/\n{2,}/).map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </div>
        </section>

        <aside className="event-detail-card" aria-labelledby="facts-title">
          <h2 id="facts-title">Details</h2>
          <dl className="event-facts" lang="en">
            <div>
              <dt>Type</dt>
              <dd>{LISTING_TYPE_LABELS[listing.type]}</dd>
            </div>
            <div>
              <dt>Posted by</dt>
              <dd>{listing.ownerName}</dd>
            </div>
            <div>
              <dt>Posted</dt>
              <dd><time dateTime={listing.createdAt}>{formatDate(listing.createdAt)}</time></dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>
                {listing.closedAt ? (
                  <>Closed on <time dateTime={listing.closedAt}>{formatDate(listing.closedAt)}</time></>
                ) : (
                  'Open'
                )}
              </dd>
            </div>
          </dl>
        </aside>
      </div>

      <ConfirmDialog
        open={confirming}
        title={`Close “${listing.title}”?`}
        confirmLabel="Yes, close it"
        busyLabel="Closing…"
        danger
        busy={closing}
        error={closeError}
        onConfirm={handleClose}
        onCancel={() => {
          setConfirming(false)
          setCloseError(null)
        }}
      >
        <p>The listing is no longer shown in the list, and other students cannot find it any more.</p>
        <p><strong>You cannot open it again.</strong></p>
      </ConfirmDialog>
    </article>
  )
}

export default ListingDetails
