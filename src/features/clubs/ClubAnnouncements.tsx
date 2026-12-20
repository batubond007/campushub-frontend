import { useEffect, useState } from 'react'
import ConfirmDialog from '@/components/ConfirmDialog'
import AnnouncementForm from '@/features/clubs/AnnouncementForm'
import { createAnnouncement, deleteAnnouncement, listAnnouncements, updateAnnouncement } from '@/features/clubs/api'
import type { Announcement, AnnouncementRequest } from '@/features/clubs/types'
import { HttpError } from '@/lib/http'

/** How many announcements are loaded at a time; "Show older announcements" loads the next ones. */
const PAGE_SIZE = 10

const formatDateTime = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Istanbul',
  }).format(new Date(iso))

/**
 * COD-16 / US-08: the announcements on a club's page, newest first (AC-03); every signed-in user sees them.
 * The club's own Club Manager (`canManage`) also posts new ones (AC-02) and edits or deletes them (AC-04);
 * Delete asks "Are you sure?" first. The backend checks the same rules (403 for everyone else).
 */
function ClubAnnouncements({ clubId, canManage }: { clubId: number; canManage: boolean }) {
  const [items, setItems] = useState<Announcement[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)

  const [message, setMessage] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [toDelete, setToDelete] = useState<Announcement | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    listAnnouncements(clubId, 0, PAGE_SIZE)
      .then((result) => {
        if (cancelled) return
        setItems(result.content)
        setPage(0)
        setHasMore(result.totalPages > 1)
      })
      .catch((e) => !cancelled && setError(e instanceof HttpError ? e.message : 'Could not load the announcements.'))
    return () => {
      cancelled = true
    }
  }, [clubId])

  async function showOlder() {
    setLoadingMore(true)
    try {
      const next = await listAnnouncements(clubId, page + 1, PAGE_SIZE)
      // Skip any announcement already shown (one may have been posted in the meantime and moved the pages).
      setItems((current) => {
        const shown = new Set((current ?? []).map((a) => a.id))
        return [...(current ?? []), ...next.content.filter((a) => !shown.has(a.id))]
      })
      setPage(next.page)
      setHasMore(next.page + 1 < next.totalPages)
    } catch (e) {
      setError(e instanceof HttpError ? e.message : 'Could not load older announcements.')
    } finally {
      setLoadingMore(false)
    }
  }

  async function post(values: AnnouncementRequest) {
    const created = await createAnnouncement(clubId, values)
    setItems((current) => [created, ...(current ?? [])])
    setMessage('Your announcement was posted. Every student can see it on this page now.')
  }

  async function saveEdit(id: number, values: AnnouncementRequest) {
    const updated = await updateAnnouncement(clubId, id, values)
    setItems((current) => current?.map((a) => (a.id === id ? updated : a)) ?? null)
    setEditingId(null)
    setMessage('Your changes were saved.')
  }

  async function confirmDelete() {
    if (!toDelete) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteAnnouncement(clubId, toDelete.id)
      removeFromList(toDelete.id)
      setMessage('The announcement was deleted.')
    } catch (e) {
      // Already gone (e.g. deleted in another tab): take it off the list too.
      if (e instanceof HttpError && e.status === 404) removeFromList(toDelete.id)
      else setDeleteError(e instanceof HttpError ? e.message : 'Could not delete the announcement. Please try again.')
    } finally {
      setDeleting(false)
    }
  }

  function removeFromList(id: number) {
    setItems((current) => current?.filter((a) => a.id !== id) ?? null)
    setToDelete(null)
  }

  return (
    <section className="event-detail-card club-announcements" aria-labelledby="announcements-title">
      <h2 id="announcements-title">Announcements</h2>

      {canManage && (
        <div className="announcement-compose">
          <h3 className="announcement-compose-title">Post an announcement</h3>
          <AnnouncementForm idPrefix="new-announcement" submitLabel="Post announcement" busyLabel="Posting…" onSubmit={post} />
        </div>
      )}

      {message && <p className="form-success" role="status">{message}</p>}
      {error && <p className="form-alert" role="alert">{error}</p>}
      {!items && !error && <p className="events-empty">Loading announcements…</p>}
      {items && items.length === 0 && (
        <p className="events-empty">
          No announcements yet.{canManage && ' Post the first one with the form above.'}
        </p>
      )}

      {items && items.length > 0 && (
        <ol className="announcement-list">
          {items.map((announcement) => (
            <li key={announcement.id} className="announcement">
              {editingId === announcement.id ? (
                <AnnouncementForm
                  idPrefix={`announcement-${announcement.id}`}
                  initial={{ title: announcement.title, body: announcement.body }}
                  submitLabel="Save changes"
                  busyLabel="Saving…"
                  onSubmit={(values) => saveEdit(announcement.id, values)}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <>
                  <h3 className="announcement-title">{announcement.title}</h3>
                  <p className="announcement-date">
                    <time dateTime={announcement.createdAt}>{formatDateTime(announcement.createdAt)}</time>
                    {announcement.updatedAt && <span className="muted"> · edited</span>}
                  </p>
                  <div className="announcement-body">
                    {announcement.body.split(/\n{2,}/).map((paragraph, i) => (
                      <p key={i}>{paragraph}</p>
                    ))}
                  </div>
                  {canManage && (
                    <div className="club-actions">
                      <button
                        type="button"
                        className="club-action"
                        onClick={() => {
                          setMessage(null)
                          setEditingId(announcement.id)
                        }}
                      >
                        Edit<span className="visually-hidden"> “{announcement.title}”</span>
                      </button>
                      <button
                        type="button"
                        className="club-action danger"
                        onClick={() => {
                          setMessage(null)
                          setDeleteError(null)
                          setToDelete(announcement)
                        }}
                      >
                        Delete<span className="visually-hidden"> “{announcement.title}”</span>
                      </button>
                    </div>
                  )}
                </>
              )}
            </li>
          ))}
        </ol>
      )}

      {hasMore && (
        <button type="button" className="button announcement-more" onClick={showOlder} disabled={loadingMore}>
          {loadingMore ? 'Loading…' : 'Show older announcements'}
        </button>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title={`Delete “${toDelete?.title ?? ''}”?`}
        confirmLabel="Yes, delete"
        busyLabel="Deleting…"
        danger
        busy={deleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      >
        <p>The announcement disappears from the club page for every student.</p>
        <p><strong>This cannot be undone.</strong></p>
      </ConfirmDialog>
    </section>
  )
}

export default ClubAnnouncements
