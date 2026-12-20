import { useEffect, useState } from 'react'
import { createClubEvent, getClub } from '@/features/clubs/api'
import type { Club } from '@/features/clubs/types'
import EventForm, { EMPTY_EVENT } from '@/features/events/EventForm'
import { HttpError } from '@/lib/http'
import { Link, navigate } from '@/lib/router'
import '@/features/events/events.css'

/**
 * COD-17 / US-09: a Club Manager creates an event for their club with a participation quota (AC-02, AC-03).
 * The club is shown as the organizer; the new event's page opens afterwards and shows the places left (AC-04).
 */
function CreateClubEventForm({ id }: { id: string }) {
  const [club, setClub] = useState<Club | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getClub(id)
      .then((found) => !cancelled && setClub(found))
      .catch((e) => !cancelled && setLoadError(e instanceof HttpError ? e.message : 'Could not load this club.'))
    return () => {
      cancelled = true
    }
  }, [id])

  if (loadError) {
    return (
      <div className="event-form-page">
        <h1 className="events-title">Create a club event</h1>
        <p className="form-alert" role="alert">{loadError}</p>
        <p><Link to="/clubs">Back to clubs</Link></p>
      </div>
    )
  }
  if (!club) return <div className="event-form-page"><p className="events-empty">Loading club…</p></div>

  return (
    <div className="event-form-page">
      <p className="events-kicker" lang="en">Club Manager · {club.name}</p>
      <h1 className="events-title">Create a club event</h1>
      <p className="events-sub">
        The event appears in every student’s event list, organised by {club.name}. Joining stops when all places are taken.
      </p>
      <EventForm
        initial={EMPTY_EVENT}
        withCapacity
        submitLabel="Create event"
        submittingLabel="Creating…"
        cancelTo={`/clubs/${club.id}`}
        onSubmit={async ({ capacity, ...fields }) => {
          const created = await createClubEvent(club.id, { ...fields, capacity: capacity ?? 0 })
          navigate(`/events/${created.id}`)
        }}
      />
    </div>
  )
}

export default CreateClubEventForm
