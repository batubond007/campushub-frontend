import { useEffect, useState } from 'react'
import { listMyClubs } from '@/features/clubs/api'
import type { Club } from '@/features/clubs/types'
import { HttpError } from '@/lib/http'
import '@/features/clubs/clubs.css'

/**
 * COD-119: on My account, the clubs the student manages as Club Manager. Shows nothing for someone who
 * manages no club, so other users' pages look the same as before.
 */
function MyClubs() {
  const [clubs, setClubs] = useState<Club[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    listMyClubs()
      .then((found) => !cancelled && setClubs(found))
      .catch((e) => !cancelled && setError(e instanceof HttpError ? e.message : 'Could not load your clubs.'))
    return () => {
      cancelled = true
    }
  }, [])

  if (error) {
    return (
      <section className="account-card">
        <h2>My clubs</h2>
        <p className="form-alert" role="alert">{error}</p>
      </section>
    )
  }
  if (!clubs || clubs.length === 0) return null

  const since = (date: string) => new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <section className="account-card" aria-labelledby="my-clubs-title">
      <h2 id="my-clubs-title">Clubs I manage</h2>
      <ul className="my-clubs">
        {clubs.map((club) => (
          <li key={club.id} className="club-card">
            <span className="club-avatar" aria-hidden="true">{club.name.trim()[0]?.toLocaleUpperCase('tr-TR')}</span>
            <div className="club-body">
              <span className="my-clubs-role">Club Manager</span>
              <h3 className="club-name">{club.name}</h3>
              <p className="club-description">{club.description}</p>
              <p className="club-manager muted">Created {since(club.createdAt)}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default MyClubs
