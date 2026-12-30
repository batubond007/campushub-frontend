// Shapes of the backend's /api/events endpoints.

export interface CampusEvent {
  id: number
  title: string
  description: string
  location: string
  startTime: string
  endTime: string
  organizerName: string
  /** Created by a University Admin. */
  official: boolean
  createdAt: string
  /** COD-15: the signed-in user has joined this event. */
  attending: boolean
}

export interface Page<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface CreateEventRequest {
  title: string
  description: string
  location: string
  startTime: string
  endTime: string
  /** COD-160: optional; empty or left out means none (and when editing, removes it). */
  contactEmail?: string
}

/** PUT /api/events/:id body. COD-159: `capacity` changes a club event's quota; left out, it stays the same. */
export interface UpdateEventRequest extends CreateEventRequest {
  capacity?: number
}

/** GET /api/events/:id — everything on the detail page. */
export interface EventDetail extends CampusEvent {
  ended: boolean
  /** COD-136: false from 24 hours before the start; the backend refuses edits after that. */
  editable: boolean
  /** COD-15: false from 12 hours before the start; the backend refuses to let anyone join after that. */
  joinable: boolean
  /** COD-15: how many students have joined. */
  participantCount: number
  /** COD-17: the club that organises it; null for an official campus event. */
  clubId: number | null
  /** COD-17: the maximum number of participants; null means no limit. */
  capacity: number | null
  /** COD-17: how many students can still join; null means no limit. */
  placesLeft: number | null
  /** COD-160: how to reach the organizer; null when none was given. */
  contactEmail: string | null
}

/** COD-17: POST /api/clubs/:id/events body; a club event also has a participation quota. */
export interface CreateClubEventRequest extends CreateEventRequest {
  capacity: number
}
