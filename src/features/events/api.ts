import type { CampusEvent, CreateEventRequest, EventDetail, Page, UpdateEventRequest } from '@/features/events/types'
import { http } from '@/lib/http'

// All event calls are made as the signed-in user ({ auth: true }): http() adds the access token
// and refreshes it when needed.

/** One page of upcoming events, soonest first. `page` counts from 0 (like Spring's Pageable). */
export function listEvents(page: number, size: number) {
  return http<Page<CampusEvent>>(`/api/events?page=${page}&size=${size}`, undefined, { auth: true })
}

/** One event with everything the detail page shows (US-06). 404 when it does not exist. */
export function getEvent(id: string) {
  return http<EventDetail>(`/api/events/${encodeURIComponent(id)}`, undefined, { auth: true })
}

/** COD-15: the events that ended in the last 5 days, newest first ("Past events"). */
export function listPastEvents() {
  return http<CampusEvent[]>('/api/events/past', undefined, { auth: true })
}

/** COD-15 "I'm Attending": the events the signed-in user has joined that have not ended, soonest first. */
export function listAttendingEvents() {
  return http<CampusEvent[]>('/api/events/attending', undefined, { auth: true })
}

/**
 * COD-15: join an event (Students and Club Managers). Answers the event with `attending: true`.
 * 409 ALREADY_JOINED when already joined, 409 EVENT_ENDED once the event is over.
 */
export function joinEvent(id: number) {
  return http<EventDetail>(`/api/events/${id}/participation`, { method: 'POST' }, { auth: true })
}

/** COD-15: cancel participation. Answers the event with `attending: false`. 409 EVENT_ENDED once it is over. */
export function cancelParticipation(id: number) {
  return http<EventDetail>(`/api/events/${id}/participation`, { method: 'DELETE' }, { auth: true })
}

/** University Admins only; the backend answers 403 for everyone else. */
export function createEvent(body: CreateEventRequest) {
  return http<CampusEvent>('/api/events', { method: 'POST', body: JSON.stringify(body) }, { auth: true })
}

/**
 * University Admins, and COD-159: the Club Manager of the organising club. Replaces the event's fields (and a club
 * event's quota when `capacity` is sent). 409 EVENT_ENDED once the event is over.
 */
export function updateEvent(id: number, body: UpdateEventRequest) {
  return http<EventDetail>(`/api/events/${id}`, { method: 'PUT', body: JSON.stringify(body) }, { auth: true })
}

/** University Admins, and COD-159: the Club Manager of the organising club. Removes the event for everyone. */
export function deleteEvent(id: number) {
  return http<void>(`/api/events/${id}`, { method: 'DELETE' }, { auth: true })
}
