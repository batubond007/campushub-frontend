import { useEffect, useState } from 'react'
import { getStudyGroup } from '@/features/studyGroups/api'
import type { StudyGroupDetail } from '@/features/studyGroups/types'
import { HttpError } from '@/lib/http'
import { getQueryParam, Link } from '@/lib/router'
import '@/features/events/events.css'
import '@/features/studyGroups/studyGroups.css'

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul' })
    .format(new Date(iso))

/** COD-19: one study group's page; every signed-in user can open it. The creator lands here after saving (AC-03). */
function StudyGroupDetails({ id }: { id: string }) {
  const [group, setGroup] = useState<StudyGroupDetail | null>(null)
  const [error, setError] = useState<{ status: number; message: string } | null>(null)

  // /study-groups/:id?created=1 is opened right after creating the group: show the message once, then tidy the
  // address so a reload does not show it again.
  const [created] = useState(() => getQueryParam('created') === '1')
  useEffect(() => {
    if (created) window.history.replaceState(null, '', `/study-groups/${id}`)
  }, [created, id])

  useEffect(() => {
    let cancelled = false
    getStudyGroup(id)
      .then((result) => !cancelled && setGroup(result))
      .catch((e) => {
        if (cancelled) return
        setError(e instanceof HttpError ? { status: e.status, message: e.message } : { status: 0, message: 'Could not load this study group.' })
      })
    return () => {
      cancelled = true
    }
  }, [id])

  if (error) {
    return (
      <div className="event-detail">
        <Link to="/study-groups" className="back-link">← All study groups</Link>
        <div className="events-empty" role="alert">
          <h1 className="event-detail-missing">{error.status === 404 ? 'Study group not found' : 'Something went wrong'}</h1>
          <p>{error.message}</p>
        </div>
      </div>
    )
  }

  if (!group) {
    return (
      <div className="event-detail">
        <p className="events-empty">Loading study group…</p>
      </div>
    )
  }

  return (
    <article className="event-detail">
      <Link to="/study-groups" className="back-link">← All study groups</Link>

      <header className="event-detail-header">
        <div className="event-detail-heading">
          <div className="event-badges">
            <span className="study-group-course">{group.course}</span>
            {group.member && <span className="event-badge official">You are a member</span>}
          </div>
          <h1 className="event-detail-title">{group.name}</h1>
          <p className="event-detail-organizer">Created by {group.creatorName}</p>
        </div>
      </header>

      {created && (
        <p className="form-success" role="status">Your study group was created. You are its first member.</p>
      )}

      <div className="event-detail-grid">
        <section className="event-detail-card" aria-labelledby="about-title">
          <h2 id="about-title">About this group</h2>
          <div className="event-detail-description">
            {group.description.split(/\n{2,}/).map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </div>
        </section>

        <aside className="event-detail-card" aria-labelledby="members-title">
          <h2 id="members-title">
            Members <span className="study-group-count">({group.memberCount})</span>
          </h2>
          <ul className="study-group-members">
            {group.members.map((name, i) => (
              <li key={i}>
                <span className="study-group-avatar" aria-hidden="true">
                  {name.trim()[0]?.toLocaleUpperCase('tr-TR')}
                </span>
                {name}
                {i === 0 && <span className="muted"> · creator</span>}
              </li>
            ))}
          </ul>
          <dl className="event-facts" lang="en">
            <div>
              <dt>Course or topic</dt>
              <dd>{group.course}</dd>
            </div>
            <div>
              <dt>Created</dt>
              <dd><time dateTime={group.createdAt}>{formatDate(group.createdAt)}</time></dd>
            </div>
          </dl>
        </aside>
      </div>
    </article>
  )
}

export default StudyGroupDetails
