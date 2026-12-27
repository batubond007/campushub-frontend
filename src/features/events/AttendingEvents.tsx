import { useEffect, useState } from 'react'
import { listAttendingEvents } from '@/features/events/api'
import EventCard from '@/features/events/EventCard'
import type { CampusEvent } from '@/features/events/types'
import { HttpError } from '@/lib/http'

/**
 * COD-15 AC-06: the events the student has joined, at the top of the events page under "I'm Attending".
 * Only upcoming ones: an event drops out of this list once it has ended.
 */
function AttendingEvents() {
  const [events, setEvents] = useState<CampusEvent[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    listAttendingEvents()
      .then((result) => !cancelled && setEvents(result))
      .catch((e) => !cancelled && setError(e instanceof HttpError ? e.message : 'Could not load the events you are attending.'))
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <section className="attending" aria-labelledby="attending-title">
      <h2 id="attending-title" className="attending-title">
        I’m Attending
        {events && events.length > 0 && <span className="attending-count">{events.length}</span>}
      </h2>
      {error && <p className="form-alert" role="alert">{error}</p>}
      {!events && !error && <p className="attending-empty">Loading…</p>}
      {events && events.length === 0 && (
        <p className="attending-empty">You haven’t joined any upcoming events yet. Open an event and choose Join.</p>
      )}
      {events && events.length > 0 && (
        <ul className="event-list">
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </ul>
      )}
    </section>
  )
}

export default AttendingEvents
