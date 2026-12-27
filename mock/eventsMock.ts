import { hasRole, userForToken } from './authMock'
import { ApiError, type Routes } from './shared'

// Mock of the backend's /api/events endpoints (COD-118 create, COD-14 list + details, edit + delete).
// Every signed-in user can list events and open one; only a University Admin can create, edit or delete one.
// COD-159: a Club Manager may also edit and delete the events of their own club (and change their quota).
// COD-15: Students and Club Managers join events and cancel their participation.
// COD-17: a Club Manager also creates club events with a participation quota (POST /api/clubs/:id/events, in
// clubsMock.ts); joining stops when they are full.

interface MockEvent {
  id: number
  title: string
  description: string
  location: string
  startTime: string
  endTime: string
  organizerName: string
  createdAt: string
  /** COD-17: set on club events only. */
  clubId?: number
  capacity?: number
  /** COD-160: optional, shown on the event page. */
  contactEmail?: string
}

const HOUR = 3_600_000
const DAY = 24 * HOUR

// Seed events at sensible local times, a few days from now.
const midnight = new Date()
midnight.setHours(0, 0, 0, 0)
const at = (days: number, hours: number) => new Date(midnight.getTime() + days * DAY + hours * HOUR).toISOString()

let nextId = 1
// Ready-made official events (created by University Admins). Descriptions use blank lines between paragraphs.
const events: MockEvent[] = [
  {
    title: 'Welcome Week Campus Tour',
    description:
      'Meet other new students and discover the main campus buildings with student guides.\n\n' +
      'The tour visits the Library, the Cafeteria, the Sports Centre and the faculty buildings, and ends at the ' +
      'Student Centre with tea and simit. Comfortable shoes recommended: the walk takes about two hours.',
    location: 'Main Gate (A1)', startTime: at(2, 10), endTime: at(2, 12), organizerName: 'ODTÜ Student Affairs',
  },
  {
    title: 'Spring Career Fair',
    description:
      'More than 60 companies meet ODTÜ students for internships and graduate positions.\n\n' +
      'Bring printed copies of your CV. The Career Centre will review CVs at its stand between 10:00 and 12:00, ' +
      'and short company talks run in Hall B every hour.',
    location: 'Kültür ve Kongre Merkezi', startTime: at(6, 10), endTime: at(6, 17), organizerName: 'ODTÜ Career Centre',
  },
  {
    title: 'Library Research Skills Workshop',
    description:
      'Learn how to find articles, use the library databases and manage your references for term projects.\n\n' +
      'Bring your laptop. Places are limited to the seminar room capacity.',
    location: 'Library, Seminar Room 2', startTime: at(9, 14), endTime: at(9, 15.5), organizerName: 'ODTÜ Library',
  },
  {
    title: 'Spring Concert: ODTÜ Symphony Orchestra',
    description:
      'The ODTÜ Symphony Orchestra plays Dvořák’s “New World” Symphony and works by Turkish composers.\n\n' +
      'Free entry for students with a student ID. Doors open 30 minutes before the concert.',
    location: 'Kültür ve Kongre Merkezi, Main Hall', startTime: at(4, 19.5), endTime: at(4, 21.5),
    organizerName: 'ODTÜ Culture Office',
  },
  {
    title: 'Mental Health Awareness Talk',
    description:
      'Counsellors from the Medical Centre talk about exam stress, sleep and where to get support on campus.\n\n' +
      'The session is in Turkish with English slides. Questions can be asked anonymously.',
    location: 'Online (link shared with registered students)', startTime: at(12, 17), endTime: at(12, 18),
    organizerName: 'ODTÜ Medical Centre',
  },
  {
    title: 'ODTÜ Spring Festival',
    description:
      'Three days of concerts, club stands and food trucks on the Devrim Stadium grounds.\n\n' +
      'Concerts run until late every night; the festival area opens at 12:00 each day.',
    location: 'Devrim Stadium', startTime: at(15, 12), endTime: at(17, 23.5), organizerName: 'ODTÜ Culture Office',
  },
  {
    title: 'Hackathon: Campus Apps',
    description:
      'A 24-hour hackathon: build an app that makes campus life easier. Teams of 2–4, mentors on site all night.\n\n' +
      'Food and drinks are provided. Bring your laptop and charger.',
    location: 'Computer Engineering Building, A101', startTime: at(20, 18), endTime: at(21, 18),
    organizerName: 'ODTÜ Computer Engineering',
  },
  // A few more, so the list has several pages to try paging with.
  ...[
    ['Chess Tournament', 'Student Centre, Room 3', 3, 13, 17],
    ['Photography Walk', 'Eymir Lake', 5, 9, 12],
    ['Startup Pitch Night', 'Technopolis, Hall 1', 7, 18, 21],
    ['Blood Donation Day', 'Medical Centre', 8, 10, 16],
    ['Debate Club Open Session', 'Faculty of Arts, Room 210', 10, 17, 19],
    ['Robotics Demo Day', 'Mechanical Engineering, Hangar', 11, 13, 17],
    ['Turkish Folk Dance Show', 'Kültür ve Kongre Merkezi, Main Hall', 13, 19, 21],
    ['Climbing Wall Taster', 'Sports Centre', 14, 15, 17],
    ['Data Science Meetup', 'Library, Seminar Room 1', 16, 18, 20],
    ['Campus Clean-up', 'Main Gate (A1)', 18, 10, 13],
    ['Film Night: Classic Turkish Cinema', 'Faculty of Architecture, Auditorium', 19, 20, 22.5],
    ['Graduate Study Abroad Info Session', 'Online (link shared with registered students)', 22, 14, 15],
  ].map(([title, location, day, from, to]) => ({
    title: String(title),
    description: `${title} at ${location}. Open to all ODTÜ students.`,
    location: String(location),
    startTime: at(Number(day), Number(from)),
    endTime: at(Number(day), Number(to)),
    organizerName: 'ODTÜ Student Affairs',
  })),
  {
    title: 'Orientation Day (past)',
    description: 'This event has already ended, so it does not appear in the upcoming list.',
    location: 'Kültür ve Kongre Merkezi', startTime: at(-3, 10), endTime: at(-3, 16), organizerName: 'ODTÜ Student Affairs',
  },
].map((event) => ({ ...event, id: nextId++, createdAt: new Date().toISOString() }))

// COD-15: who has joined which event (event id -> e-mails of the students who joined it).
const participants = new Map<number, Set<string>>()
const joinedBy = (event: MockEvent) => participants.get(event.id) ?? new Set<string>()
const hasEnded = (event: MockEvent) => Date.parse(event.endTime) <= Date.now()
// COD-136: editing closes 24 hours before the start.
const EDIT_CUTOFF_MS = 24 * 60 * 60 * 1000
const canBeEdited = (event: MockEvent) => Date.now() < Date.parse(event.startTime) - EDIT_CUTOFF_MS
// COD-15: joining closes 12 hours before the start; the events page also shows events that ended in the last 5 days.
const JOIN_CUTOFF_MS = 12 * 60 * 60 * 1000
const PAST_WINDOW_MS = 5 * 24 * 60 * 60 * 1000
const canBeJoined = (event: MockEvent) => Date.now() < Date.parse(event.startTime) - JOIN_CUTOFF_MS

/** `email`: the signed-in user, so `attending` says whether they have joined the event. */
function summary(event: MockEvent, email: string) {
  const { clubId, capacity, contactEmail, ...fields } = event
  return { ...fields, official: clubId === undefined, attending: joinedBy(event).has(email) }
}

/** COD-17: places left on a club event; null when there is no limit. */
const placesLeft = (event: MockEvent) =>
  event.capacity === undefined ? null : Math.max(0, event.capacity - joinedBy(event).size)

export function details(event: MockEvent, email: string) {
  return {
    ...summary(event, email), ended: hasEnded(event), editable: canBeEdited(event),
    joinable: canBeJoined(event), participantCount: joinedBy(event).size,
    clubId: event.clubId ?? null, capacity: event.capacity ?? null, placesLeft: placesLeft(event),
    contactEmail: event.contactEmail ?? null,
  }
}

/** COD-17: a new club event, organised (and named) by the club. */
export function addClubEvent(
  fields: ReturnType<typeof readEventBody>, club: { id: number; name: string }, capacity: number, email: string,
) {
  const event: MockEvent = {
    id: nextId++, ...fields, organizerName: club.name, createdAt: new Date().toISOString(), clubId: club.id, capacity,
  }
  events.push(event)
  return details(event, email)
}

/** COD-17: deleting a club deletes its events and their participations (ON DELETE CASCADE). */
export function removeClubEvents(clubId: number) {
  for (let i = events.length - 1; i >= 0; i--) {
    if (events[i].clubId === clubId) {
      participants.delete(events[i].id)
      events.splice(i, 1)
    }
  }
}

/** Only Students and Club Managers join events (not University Admins). */
function requireStudent(token: string | null) {
  const user = userForToken(token)
  if (!hasRole(user, 'STUDENT', 'CLUB_MANAGER')) {
    throw new ApiError(403, 'FORBIDDEN', 'Only students can join events.')
  }
  return user
}

const LIMITS = { title: 120, description: 2000, location: 200 } as const

function findEvent(id: string) {
  const event = events.find((e) => e.id === Number(id))
  if (!event) throw new ApiError(404, 'NOT_FOUND', 'This event could not be found. It may have been removed.')
  return event
}

/**
 * COD-159: who manages a club. clubsMock.ts sets this (it already imports this file, so this file cannot import it).
 */
let clubManagerOf: (clubId: number) => number | undefined = () => undefined
export function setClubManagerLookup(lookup: (clubId: number) => number | undefined) {
  clubManagerOf = lookup
}

/** COD-159: University Admins edit and delete every event, Club Managers only their own club's (checked next). */
function requireEventManagerRole(token: string | null, action: 'edit' | 'delete') {
  const user = userForToken(token)
  if (!hasRole(user, 'UNIVERSITY_ADMIN', 'CLUB_MANAGER')) {
    throw new ApiError(403, 'FORBIDDEN', `Only a University Admin or the club's Club Manager can ${action} events.`)
  }
  return user
}

/** COD-159 AC-04: a Club Manager gets 403 for an official event or another club's event. */
function requireOwnClubEvent(user: ReturnType<typeof userForToken>, event: MockEvent, action: 'edit' | 'delete') {
  if (hasRole(user, 'UNIVERSITY_ADMIN')) return
  if (event.clubId === undefined || clubManagerOf(event.clubId) !== user.id) {
    throw new ApiError(403, 'FORBIDDEN', `A Club Manager can only ${action} the events of their own club.`)
  }
}

/** COD-159: a new quota for a club event (left out: unchanged), never below the students who have joined. */
function readCapacity(body: Record<string, unknown>, event: MockEvent) {
  if (event.clubId === undefined || body.capacity === undefined || body.capacity === null) return event.capacity
  const capacity = Number(body.capacity)
  const problem = (message: string) =>
    new ApiError(400, 'VALIDATION_FAILED', 'Please check the highlighted fields.', { capacity: message })
  if (!Number.isInteger(capacity) || capacity < 1) throw problem('Maximum number of participants must be at least 1.')
  if (capacity > 10_000) throw problem('Maximum number of participants can be at most 10000.')
  const joined = joinedBy(event).size
  if (capacity < joined) {
    throw problem(`The maximum number of participants cannot be lower than the number who have already joined (${joined}).`)
  }
  return capacity
}

/** Only a University Admin may create campus events. */
function requireUniversityAdmin(token: string | null, action: 'create' | 'edit' | 'delete') {
  const user = userForToken(token)
  if (!hasRole(user, 'UNIVERSITY_ADMIN')) {
    throw new ApiError(403, 'FORBIDDEN', `Only a University Admin can ${action} campus events.`)
  }
  return user
}

/**
 * Checks the body of a create or edit request, the same way for both (and for club events, COD-17). The start must
 * come after `earliestStart.at`; an edit that keeps the start time passes null.
 */
export function readEventBody(
  body: Record<string, unknown>,
  earliestStart: { at: number; message: string } | null = { at: Date.now(), message: 'Start time must be in the future.' },
) {
  const errors: Record<string, string> = {}
  const text = (field: keyof typeof LIMITS, label: string) => {
    const value = String(body[field] ?? '').trim()
    if (!value) errors[field] = `${label} is required.`
    else if (value.length > LIMITS[field]) errors[field] = `${label} can be at most ${LIMITS[field]} characters.`
    return value
  }
  const title = text('title', 'Title')
  const description = text('description', 'Description')
  const location = text('location', 'Location')

  const start = Date.parse(String(body.startTime ?? ''))
  const end = Date.parse(String(body.endTime ?? ''))
  if (Number.isNaN(start)) errors.startTime = 'Start time is required.'
  else if (earliestStart && start <= earliestStart.at) errors.startTime = earliestStart.message
  if (Number.isNaN(end)) errors.endTime = 'End time is required.'
  else if (!Number.isNaN(start) && end <= start) errors.endTime = 'End time must be after the start time.'
  // COD-160: optional; left out or empty means none (and an edit removes it, like the backend).
  const contactEmail = String(body.contactEmail ?? '').trim()
  if (contactEmail.length > 254) errors.contactEmail = 'Contact e-mail can be at most 254 characters.'
  else if (contactEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contactEmail)) {
    errors.contactEmail = 'Please enter a valid e-mail address.'
  }
  if (Object.keys(errors).length) {
    throw new ApiError(400, 'VALIDATION_FAILED', 'Please check the highlighted fields.', errors)
  }
  return {
    title, description, location, startTime: new Date(start).toISOString(), endTime: new Date(end).toISOString(),
    contactEmail: contactEmail || undefined,
  }
}
const DEFAULT_PAGE_SIZE = 10
const MAX_PAGE_SIZE = 50

export const eventRoutes: Routes = {
  // ?page= counts from 0 and ?size= is 1–50 (defaults 0 and 10), like Spring's Pageable.
  // A page past the end is not an error: it just has no content.
  'GET /api/events': (_body, token, _params, ctx) => {
    const user = userForToken(token)
    const rawPage = ctx.query.get('page') ?? '0'
    const rawSize = ctx.query.get('size') ?? String(DEFAULT_PAGE_SIZE)
    const page = Number(rawPage)
    const size = Number(rawSize)
    const errors: Record<string, string> = {}
    if (!Number.isInteger(page) || page < 0) errors.page = 'page must be a whole number, 0 or more.'
    if (!Number.isInteger(size) || size < 1 || size > MAX_PAGE_SIZE) {
      errors.size = `size must be a whole number from 1 to ${MAX_PAGE_SIZE}.`
    }
    if (Object.keys(errors).length) throw new ApiError(400, 'VALIDATION_FAILED', 'Invalid paging parameters.', errors)

    const upcoming = events
      .filter((event) => Date.parse(event.endTime) > Date.now())
      .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime))
    return {
      content: upcoming.slice(page * size, page * size + size).map((event) => summary(event, user.email)),
      page,
      size,
      totalElements: upcoming.length,
      totalPages: Math.ceil(upcoming.length / size),
    }
  },

  // "I'm Attending" (COD-15 AC-06): the user's joined events that have not ended, soonest first.
  // Listed before /api/events/:id so "attending" is not taken for an id.
  // Events that ended in the last 5 days, newest first ("Past events"). Listed before /api/events/:id.
  'GET /api/events/past': (_body, token) => {
    const user = userForToken(token)
    const now = Date.now()
    return events
      .filter((event) => hasEnded(event) && Date.parse(event.endTime) > now - PAST_WINDOW_MS)
      .sort((a, b) => Date.parse(b.startTime) - Date.parse(a.startTime))
      .map((event) => summary(event, user.email))
  },

  'GET /api/events/attending': (_body, token) => {
    const user = userForToken(token)
    return events
      .filter((event) => !hasEnded(event) && joinedBy(event).has(user.email))
      .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime))
      .map((event) => summary(event, user.email))
  },

  'GET /api/events/:id': (_body, token, params) => {
    const user = userForToken(token)
    return details(findEvent(params.id), user.email)
  },

  // COD-15: join (AC-02, AC-03, AC-05) and cancel participation (AC-04).
  'POST /api/events/:id/participation': (_body, token, params) => {
    const user = requireStudent(token)
    const event = findEvent(params.id)
    if (hasEnded(event)) {
      throw new ApiError(409, 'EVENT_ENDED', 'This event has already ended and can no longer be joined.')
    }
    const joined = joinedBy(event)
    if (joined.has(user.email)) throw new ApiError(409, 'ALREADY_JOINED', 'You have already joined this event.')
    if (!canBeJoined(event)) {
      throw new ApiError(409, 'EVENT_JOIN_CLOSED', 'Joining closes 12 hours before the event starts, so this event can no longer be joined.')
    }
    if (placesLeft(event) === 0) throw new ApiError(409, 'EVENT_FULL', 'This event is full. No places are left.')
    participants.set(event.id, joined.add(user.email))
    return details(event, user.email)
  },

  'DELETE /api/events/:id/participation': (_body, token, params) => {
    const user = requireStudent(token)
    const event = findEvent(params.id)
    if (hasEnded(event)) {
      throw new ApiError(409, 'EVENT_ENDED', 'This event has already ended, so your participation can no longer be cancelled.')
    }
    joinedBy(event).delete(user.email)
    return details(event, user.email)
  },

  'POST /api/events': (body, token) => {
    const user = requireUniversityAdmin(token, 'create')
    const fields = readEventBody(body)
    const event: MockEvent = { id: nextId++, ...fields, organizerName: user.fullName, createdAt: new Date().toISOString() }
    events.push(event)
    return summary(event, user.email)
  },

  // Edit an event (all fields are sent again). The organizer stays the original one.
  'PUT /api/events/:id': (body, token, params) => {
    const user = requireEventManagerRole(token, 'edit')
    const event = findEvent(params.id)
    requireOwnClubEvent(user, event, 'edit')
    if (Date.parse(event.endTime) <= Date.now()) {
      throw new ApiError(409, 'EVENT_ENDED', 'This event has already ended and can no longer be edited.')
    }
    if (!canBeEdited(event)) {
      throw new ApiError(409, 'EVENT_EDIT_CLOSED', 'This event starts in less than 24 hours and can no longer be edited.')
    }
    // COD-153: a new start time must be at least 24 hours away (Sprint 2 review finding 2); an unchanged one already is.
    const startChanged = Date.parse(String(body.startTime ?? '')) !== Date.parse(event.startTime)
    const fields = readEventBody(body, startChanged
      ? { at: Date.now() + EDIT_CUTOFF_MS, message: 'A new start time must be at least 24 hours away.' }
      : null)
    const capacity = readCapacity(body, event)
    Object.assign(event, fields, capacity === undefined ? {} : { capacity })
    return details(event, user.email)
  },

  'DELETE /api/events/:id': (_body, token, params) => {
    const user = requireEventManagerRole(token, 'delete')
    const event = findEvent(params.id)
    requireOwnClubEvent(user, event, 'delete')
    events.splice(events.indexOf(event), 1)
    participants.delete(event.id)
    return undefined
  },
}
