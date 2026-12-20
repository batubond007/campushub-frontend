import { useEffect, useState } from 'react'
import { useAuth } from '@/features/auth/AuthContext'
import { listStudyGroups } from '@/features/studyGroups/api'
import type { StudyGroup } from '@/features/studyGroups/types'
import { canCreateStudyGroups } from '@/features/studyGroups/validation'
import { HttpError } from '@/lib/http'
import { Link } from '@/lib/router'
import '@/features/events/events.css'
import '@/features/clubs/clubs.css'
import '@/features/studyGroups/studyGroups.css'

// The largest page the API gives. Paging and search come with a later study-group list story.
const PAGE_SIZE = 50

/** COD-19: every study group, newest first. Students and Club Managers also get "Create study group". */
function StudyGroupList() {
  const { user } = useAuth()
  const canCreate = canCreateStudyGroups(user?.role)
  const [groups, setGroups] = useState<StudyGroup[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    listStudyGroups(0, PAGE_SIZE)
      .then((page) => !cancelled && setGroups(page.content))
      .catch((e) => !cancelled && setError(e instanceof HttpError ? e.message : 'Could not load study groups.'))
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="events">
      <header className="events-header">
        <div>
          <p className="events-kicker" lang="en">Find study partners</p>
          <h1 className="events-title">Study groups</h1>
          <p className="events-sub">Meet classmates who take the same courses and study together.</p>
        </div>
        {canCreate && <Link to="/study-groups/new" className="button primary">+ Create study group</Link>}
      </header>

      {error && <p className="form-alert" role="alert">{error}</p>}

      {!groups && !error && <p className="events-empty">Loading study groups…</p>}
      {groups && groups.length === 0 && (
        <p className="events-empty">
          There are no study groups yet.
          {canCreate && ' Create the first one with “Create study group”.'}
        </p>
      )}
      {groups && groups.length > 0 && (
        <ul className="club-list">
          {groups.map((group) => (
            <li key={group.id} className="club-card study-group-card">
              <span className="club-avatar" aria-hidden="true">
                {group.name.trim()[0]?.toLocaleUpperCase('tr-TR')}
              </span>
              <div className="club-body">
                <span className="study-group-course">{group.course}</span>
                <h2 className="club-name">
                  <Link to={`/study-groups/${group.id}`} className="study-group-link">{group.name}</Link>
                </h2>
                <p className="club-description">{group.description}</p>
                <p className="club-manager">
                  <span className="muted">Created by </span>
                  <strong>{group.creatorName}</strong>
                  <span className="muted"> · {group.memberCount} {group.memberCount === 1 ? 'member' : 'members'}</span>
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default StudyGroupList
