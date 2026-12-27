import { useEffect, useState } from 'react'
import { listPastEvents } from '@/features/events/api'
import EventCard from '@/features/events/EventCard'
import type { CampusEvent } from '@/features/events/types'
import { HttpError } from '@/lib/http'

/**
 * COD-15: the events that ended in the last 5 days, below the upcoming ones, newest first and marked "Ended".
 * Hidden when there are none.
 */
function PastEvents() {
  const [events, setEvents] = useState<CampusEvent[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    listPastEvents()
      .then((result) => !cancelled && setEvents(result))
      .catch((e) => !cancelled && setError(e instanceof HttpError ? e.message : 'Could not load past events.'))
    return () => {
      cancelled = true
    }
  }, [])

  if (!error && (!events || events.length === 0)) return null

  return (
    <section className="past-events" aria-labelledby="past-events-title">
      <h2 id="past-events-title" className="events-section-title">Past events</h2>
      <p className="past-events-sub">Events that ended in the last 5 days, newest first.</p>
      {error && <p className="form-alert" role="alert">{error}</p>}
      {events && events.length > 0 && (
        <ul className="event-list">
          {events.map((event) => (
            <EventCard key={event.id} event={event} ended />
          ))}
        </ul>
      )}
    </section>
  )
}

export default PastEvents
