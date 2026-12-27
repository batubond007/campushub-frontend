import { useEffect, useState } from 'react'
import { listJoinedClubs } from '@/features/clubs/api'
import type { Club } from '@/features/clubs/types'
import { HttpError } from '@/lib/http'
import { Link } from '@/lib/router'

/**
 * COD-158 / US-27: the clubs the signed-in student has joined, A to Z, at the top of the Clubs page, so they can
 * open them quickly (AC-01). It is loaded every time the page opens, so a club that was just joined or left on its
 * page already shows or is gone (AC-02). With no club yet, a short message says how to join one (AC-03).
 */
function MyClubs() {
  const [clubs, setClubs] = useState<Club[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    listJoinedClubs()
      .then((found) => !cancelled && setClubs(found))
      .catch((e) => !cancelled && setError(e instanceof HttpError ? e.message : 'Could not load your clubs.'))
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <section className="my-clubs" aria-labelledby="my-clubs-title">
      <h2 id="my-clubs-title" className="club-section-title">My clubs</h2>
      {error && <p className="form-alert" role="alert">{error}</p>}
      {!clubs && !error && <p className="my-clubs-empty">Loading your clubs…</p>}
      {clubs && clubs.length === 0 && (
        <p className="my-clubs-empty">You have not joined any clubs yet. Open a club below and choose “Join club”.</p>
      )}
      {clubs && clubs.length > 0 && (
        <ul className="my-clubs-list">
          {clubs.map((club) => (
            <li key={club.id}>
              <Link to={`/clubs/${club.id}`} className="my-clubs-link">{club.name}</Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default MyClubs
