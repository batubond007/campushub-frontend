import { useEffect, useState } from 'react'
import { useAuth } from '@/features/auth/AuthContext'
import { isUniversityAdmin } from '@/features/auth/roles'
import ClubAnnouncements from '@/features/clubs/ClubAnnouncements'
import MembershipPanel from '@/features/clubs/MembershipPanel'
import { getClub, listMyClubs } from '@/features/clubs/api'
import { canJoinClubs } from '@/features/clubs/membership'
import type { ClubDetail } from '@/features/clubs/types'
import { HttpError } from '@/lib/http'
import { getQueryParam, Link } from '@/lib/router'
import '@/features/events/events.css'
import '@/features/clubs/clubs.css'

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul' })
    .format(new Date(iso))

/**
 * COD-16 / US-08: one club's page, for every signed-in user: its details and its announcements. The club's own
 * Club Manager edits the club (AC-01) and posts, edits and deletes announcements (AC-02–04); a University Admin
 * can still edit every club (COD-119). COD-18 / US-10: Students and Club Managers join and leave the club here.
 * The backend checks the same rules, so this only decides what is shown.
 */
function ClubDetails({ id }: { id: string }) {
  const { user } = useAuth()
  const [club, setClub] = useState<ClubDetail | null>(null)
  const [error, setError] = useState<{ status: number; message: string } | null>(null)
  // Is the signed-in user this club's Club Manager? Read from "the clubs I manage" (GET /api/me/clubs).
  const [managesThisClub, setManagesThisClub] = useState(false)

  // /clubs/:id?edited=1 is opened right after the Club Manager saved the club: show the message once, then tidy
  // the address so a reload does not show it again.
  const [edited] = useState(() => getQueryParam('edited') === '1')
  useEffect(() => {
    if (edited) window.history.replaceState(null, '', `/clubs/${id}`)
  }, [edited, id])

  useEffect(() => {
    let cancelled = false
    getClub(id)
      .then((found) => !cancelled && setClub(found))
      .catch((e) => {
        if (cancelled) return
        setError(e instanceof HttpError ? { status: e.status, message: e.message } : { status: 0, message: 'Could not load this club.' })
      })
    return () => {
      cancelled = true
    }
  }, [id])

  useEffect(() => {
    if (user?.role !== 'CLUB_MANAGER') return
    let cancelled = false
    listMyClubs()
      .then((mine) => !cancelled && setManagesThisClub(mine.some((c) => String(c.id) === id)))
      .catch(() => {
        // Without the list the page only hides the manager's buttons; the club itself still shows.
      })
    return () => {
      cancelled = true
    }
  }, [id, user?.role])

  if (error) {
    return (
      <div className="event-detail">
        <Link to="/clubs" className="back-link">← All clubs</Link>
        <div className="events-empty" role="alert">
          <h1 className="event-detail-missing">{error.status === 404 ? 'Club not found' : 'Something went wrong'}</h1>
          <p>{error.message}</p>
        </div>
      </div>
    )
  }

  if (!club) {
    return (
      <div className="event-detail">
        <p className="events-empty">Loading club…</p>
      </div>
    )
  }

  // A Developer Admin (COD-133) can do what a Club Manager can, for every club.
  const canManage = managesThisClub || user?.role === 'DEVELOPER_ADMIN'
  const canEdit = canManage || isUniversityAdmin(user?.role)

  return (
    <article className="event-detail">
      <Link to="/clubs" className="back-link">← All clubs</Link>

      <header className="event-detail-header">
        <span className="club-avatar club-avatar-large" aria-hidden="true">
          {club.name.trim()[0]?.toLocaleUpperCase('tr-TR')}
        </span>
        <div className="event-detail-heading">
          {managesThisClub && (
            <div className="event-badges">
              <span className="event-badge official">You manage this club</span>
            </div>
          )}
          <h1 className="event-detail-title">{club.name}</h1>
          <p className="event-detail-organizer">Club Manager: {club.managerName}</p>
        </div>
        {canEdit && (
          <div className="event-admin-actions">
            {canManage && <Link to={`/clubs/${club.id}/events/new`} className="button primary">+ Create event</Link>}
            <Link to={`/clubs/${club.id}/edit`} className="button">Edit club</Link>
          </div>
        )}
      </header>

      {edited && <p className="form-success" role="status">Your changes to the club were saved.</p>}

      <div className="event-detail-grid">
        <div className="club-detail-main">
          <MembershipPanel club={club} canJoin={canJoinClubs(user?.role)} onChange={setClub} />

          <section className="event-detail-card" aria-labelledby="about-title">
            <h2 id="about-title">About this club</h2>
            <div className="event-detail-description">
              {club.description.split(/\n{2,}/).map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>
          </section>

          <ClubAnnouncements clubId={club.id} canManage={canManage} />
        </div>

        <aside className="event-detail-card" aria-labelledby="facts-title">
          <h2 id="facts-title">Club details</h2>
          <dl className="event-facts" lang="en">
            <div>
              <dt>Club Manager</dt>
              <dd>{club.managerName}</dd>
            </div>
            <div>
              <dt>Members</dt>
              <dd>{club.memberCount}</dd>
            </div>
            <div>
              <dt>On CampusHub since</dt>
              <dd><time dateTime={club.createdAt}>{formatDate(club.createdAt)}</time></dd>
            </div>
          </dl>
        </aside>
      </div>
    </article>
  )
}

export default ClubDetails
