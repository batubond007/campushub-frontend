import { useEffect, useState } from 'react'
import ConfirmDialog from '@/components/ConfirmDialog'
import { useAuth } from '@/features/auth/AuthContext'
import { isUniversityAdmin } from '@/features/auth/roles'
import { deleteClub, listClubs } from '@/features/clubs/api'
import { canJoinClubs } from '@/features/clubs/membership'
import MyClubs from '@/features/clubs/MyClubs'
import type { Club } from '@/features/clubs/types'
import { HttpError } from '@/lib/http'
import { Link } from '@/lib/router'
import '@/features/events/events.css'
import '@/features/clubs/clubs.css'

// The largest page the API gives. Paging and search come with the club list story (US-10).
const PAGE_SIZE = 50

/**
 * Every club, A to Z (COD-119, AC-04: a new club shows up here); each name opens the club's page (COD-16).
 * COD-158: Students and Club Managers first see "My clubs", the clubs they have joined.
 * A University Admin also gets Create club, and on
 * each club Edit, Change Club Manager and Delete (Delete asks "Are you sure?" first).
 * /clubs?created=, ?edited= or ?updated=<id> is opened right after such a change: that club is highlighted once.
 */
function ClubList() {
  const { user } = useAuth()
  const isAdmin = isUniversityAdmin(user?.role)
  const [clubs, setClubs] = useState<Club[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Remember the ?created= / ?edited= / ?updated= id once, then drop it from the address, so a reload does not
  // show the message again.
  const [changed] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    for (const kind of ['created', 'edited', 'updated'] as const) {
      const id = Number(params.get(kind))
      if (id) return { kind, id }
    }
    return null
  })
  useEffect(() => {
    if (changed) window.history.replaceState(null, '', '/clubs')
  }, [changed])

  const [toDelete, setToDelete] = useState<Club | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deleted, setDeleted] = useState<Club | null>(null)

  useEffect(() => {
    let cancelled = false
    listClubs(0, PAGE_SIZE)
      .then((page) => !cancelled && setClubs(page.content))
      .catch((e) => !cancelled && setError(e instanceof HttpError ? e.message : 'Could not load clubs.'))
    return () => {
      cancelled = true
    }
  }, [])

  async function confirmDelete() {
    if (!toDelete) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteClub(toDelete.id)
      setClubs((current) => current?.filter((club) => club.id !== toDelete.id) ?? null)
      setDeleted(toDelete)
      setToDelete(null)
    } catch (e) {
      // Already gone (e.g. deleted in another tab): take it off the list too.
      if (e instanceof HttpError && e.status === 404) {
        setClubs((current) => current?.filter((club) => club.id !== toDelete.id) ?? null)
        setToDelete(null)
      } else {
        setDeleteError(e instanceof HttpError ? e.message : 'Could not delete the club. Please try again.')
      }
    } finally {
      setDeleting(false)
    }
  }

  const changedClub = changed && !deleted ? clubs?.find((club) => club.id === changed.id) : undefined

  return (
    <div className="events">
      <header className="events-header">
        <div>
          <p className="events-kicker" lang="en">Student clubs</p>
          <h1 className="events-title">Clubs</h1>
          <p className="events-sub">Student clubs at ODTÜ and who runs them.</p>
        </div>
        {isAdmin && <Link to="/clubs/new" className="button primary">+ Create club</Link>}
      </header>

      {changedClub && (
        <p className="form-success" role="status">
          {changed?.kind === 'created' && <>“{changedClub.name}” was created. {changedClub.managerName} is now its Club Manager.</>}
          {changed?.kind === 'edited' && <>“{changedClub.name}” was updated.</>}
          {changed?.kind === 'updated' && <>{changedClub.managerName} is now the Club Manager of “{changedClub.name}”.</>}
        </p>
      )}
      {deleted && (
        <p className="form-success" role="status">
          “{deleted.name}” was deleted. {deleted.managerName} is a Student again.
        </p>
      )}
      {error && <p className="form-alert" role="alert">{error}</p>}

      {canJoinClubs(user?.role) && (
        <>
          <MyClubs />
          <h2 className="club-section-title">All clubs</h2>
        </>
      )}

      {!clubs && !error && <p className="events-empty">Loading clubs…</p>}
      {clubs && clubs.length === 0 && (
        <p className="events-empty">
          There are no clubs yet.
          {isAdmin && ' Create the first one with “Create club”.'}
        </p>
      )}
      {clubs && clubs.length > 0 && (
        <ul className="club-list">
          {clubs.map((club) => (
            <li key={club.id} className={`club-card${club.id === changedClub?.id ? ' is-new' : ''}`}>
              <span className="club-avatar" aria-hidden="true">
                {club.name.trim()[0]?.toLocaleUpperCase('tr-TR')}
              </span>
              <div className="club-body">
                <h2 className="club-name">
                  <Link to={`/clubs/${club.id}`} className="club-name-link">{club.name}</Link>
                </h2>
                <p className="club-description">{club.description}</p>
                <p className="club-manager">
                  <span className="muted">Club Manager: </span>
                  <strong>{club.managerName}</strong>
                </p>
                {isAdmin && (
                  <div className="club-actions">
                    <Link to={`/clubs/${club.id}/edit`} className="club-action">
                      Edit<span className="visually-hidden"> {club.name}</span>
                    </Link>
                    <Link to={`/clubs/${club.id}/manager`} className="club-action">
                      Change Club Manager<span className="visually-hidden"> of {club.name}</span>
                    </Link>
                    <button
                      type="button"
                      className="club-action danger"
                      onClick={() => {
                        setDeleteError(null)
                        setToDelete(club)
                      }}
                    >
                      Delete<span className="visually-hidden"> {club.name}</span>
                    </button>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title={`Delete “${toDelete?.name ?? ''}”?`}
        confirmLabel="Yes, delete"
        busyLabel="Deleting…"
        danger
        busy={deleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      >
        <p>
          The club disappears from the club list for every student. {toDelete?.managerName} goes back to being a
          Student and no longer sees it on their profile.
        </p>
        <p><strong>This cannot be undone.</strong></p>
      </ConfirmDialog>
    </div>
  )
}

export default ClubList
