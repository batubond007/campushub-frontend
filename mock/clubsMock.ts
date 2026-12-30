import { allUsers, findUser, hasRole, roleOf, userForToken } from './authMock'
import { addClubEvent, readEventBody, removeClubEvents, setClubManagerLookup } from './eventsMock'
import { ApiError, type Routes } from './shared'

// Mock of the backend's /api/clubs endpoints (COD-119 / US-23, COD-16 / US-08).
// Every signed-in user can list clubs and open one; only a University Admin can create and delete one and change
// its Club Manager. A club is edited by a University Admin or by its own Club Manager (COD-16), who also posts,
// edits and deletes its announcements. COD-18: Students and Club Managers join and leave clubs. A Club Manager must be a verified student; their role becomes CLUB_MANAGER, and goes
// back to STUDENT when the club gets another manager or is deleted.

interface MockClub {
  id: number
  managerId: number
  name: string
  description: string
  managerName: string
  createdAt: string
}

interface MockAnnouncement {
  id: number
  clubId: number
  title: string
  body: string
  createdAt: string
  updatedAt: string | null
}

let nextId = 1
const clubs: MockClub[] = []
// COD-159: the events mock asks who manages a club before a Club Manager edits or deletes a club event.
setClubManagerLookup((clubId) => clubs.find((club) => club.id === clubId)?.managerId)
/** COD-18: who has joined which club, as "clubId:userId" (one entry per member, like the unique key). */
const memberships = new Set<string>()
const membershipKey = (clubId: number, userId: number) => `${clubId}:${userId}`
const memberCount = (clubId: number) => [...memberships].filter((key) => key.startsWith(`${clubId}:`)).length

/** COD-18: what GET /api/clubs/:id and the membership endpoints answer. */
const detail = (club: MockClub, userId: number) => ({
  ...summary(club),
  memberCount: memberCount(club.id),
  member: memberships.has(membershipKey(club.id, userId)),
})

/** Students and Club Managers (and Developer Admins) join clubs; admins get 403, like on the backend. */
function requireMemberRole(token: string | null) {
  const user = userForToken(token)
  if (!hasRole(user, 'STUDENT', 'CLUB_MANAGER')) throw forbidden()
  return user
}

let nextAnnouncementId = 1
const announcements: MockAnnouncement[] = []
const ANNOUNCEMENT_LIMITS = { title: 120, body: 2000 } as const

const LIMITS = { name: 100, description: 1000 } as const
const DEFAULT_PAGE_SIZE = 20
const MAX_PAGE_SIZE = 50

/** Same rule as the backend: names are compared trimmed and in lower case. */
const nameKey = (name: string) => name.trim().toLowerCase()

function requireUniversityAdmin(token: string | null) {
  const user = userForToken(token)
  if (!hasRole(user, 'UNIVERSITY_ADMIN')) throw new ApiError(403, 'FORBIDDEN', 'You do not have permission to do this.')
  return user
}

const forbidden = () => new ApiError(403, 'FORBIDDEN', 'You do not have permission to do this.')

/** COD-16: the club, if the signed-in user is its Club Manager (or a Developer Admin); 403 for everyone else. */
function requireClubManager(token: string | null, clubId: string) {
  const user = userForToken(token)
  if (!hasRole(user, 'CLUB_MANAGER')) throw forbidden()
  const club = findClub(clubId)
  if (club.managerId !== user.id && roleOf(user) !== 'DEVELOPER_ADMIN') throw forbidden()
  return club
}

function findAnnouncement(club: MockClub, id: string) {
  const announcement = announcements.find((a) => a.id === Number(id) && a.clubId === club.id)
  if (!announcement) throw new ApiError(404, 'NOT_FOUND', 'This announcement could not be found. It may have been removed.')
  return announcement
}

/** Same rules as the backend's AnnouncementRequest. */
function announcementFields(body: Record<string, unknown>) {
  const title = String(body.title ?? '').trim()
  const text = String(body.body ?? '').trim()
  const errors: Record<string, string> = {}
  if (!title) errors.title = 'Title is required.'
  else if (title.length > ANNOUNCEMENT_LIMITS.title) errors.title = `Title can be at most ${ANNOUNCEMENT_LIMITS.title} characters.`
  if (!text) errors.body = 'Text is required.'
  else if (text.length > ANNOUNCEMENT_LIMITS.body) errors.body = `Text can be at most ${ANNOUNCEMENT_LIMITS.body} characters.`
  if (Object.keys(errors).length) throw new ApiError(400, 'VALIDATION_FAILED', 'Please check the highlighted fields.', errors)
  return { title, body: text }
}

const managerProblem = (message: string) =>
  new ApiError(400, 'VALIDATION_FAILED', 'Please check the highlighted fields.', { managerEmail: message })

/** The student who will manage a club: a verified student who manages no club yet. */
function clubManager(email: string) {
  const manager = findUser(email)
  if (!manager) throw managerProblem('No CampusHub account uses this e-mail. The student must sign up first.')
  if (manager.status === 'PENDING_VERIFICATION') throw managerProblem('This student has not verified their e-mail yet.')
  if (manager.status !== 'ACTIVE') throw managerProblem('This account is disabled.')
  if (manager.role === 'CLUB_MANAGER') throw managerProblem('This student already manages a club.')
  if (manager.role !== 'STUDENT') throw managerProblem('Only a student can be a Club Manager.')
  return manager
}

function findClub(id: string) {
  const club = clubs.find((c) => c.id === Number(id))
  if (!club) throw new ApiError(404, 'NOT_FOUND', 'This club could not be found. It may have been removed.')
  return club
}

/** What the API sends: managerId stays inside the mock. */
const summary = ({ managerId: _managerId, ...club }: MockClub) => club

export const clubRoutes: Routes = {
  // A to Z; ?page= from 0 and ?size= 1–50 (defaults 0 and 20), like GET /api/events.
  'GET /api/clubs': (_body, token, _params, ctx) => {
    userForToken(token)
    const page = Number(ctx.query.get('page') ?? '0')
    const size = Number(ctx.query.get('size') ?? String(DEFAULT_PAGE_SIZE))
    const errors: Record<string, string> = {}
    if (!Number.isInteger(page) || page < 0) errors.page = 'page must be a whole number, 0 or more.'
    if (!Number.isInteger(size) || size < 1 || size > MAX_PAGE_SIZE) {
      errors.size = `size must be a whole number from 1 to ${MAX_PAGE_SIZE}.`
    }
    if (Object.keys(errors).length) throw new ApiError(400, 'VALIDATION_FAILED', 'Invalid paging parameters.', errors)

    const sorted = [...clubs].sort((a, b) => a.name.localeCompare(b.name, 'tr') || a.id - b.id)
    return {
      content: sorted.slice(page * size, page * size + size).map(summary),
      page,
      size,
      totalElements: sorted.length,
      totalPages: Math.ceil(sorted.length / size),
    }
  },

  // Verified students without a club whose name or e-mail contains ?q= (empty = all), A to Z, at most 10.
  'GET /api/clubs/manager-candidates': (_body, token, _params, ctx) => {
    requireUniversityAdmin(token)
    const text = (ctx.query.get('q') ?? '').trim().toLocaleLowerCase('tr-TR')
    return allUsers()
      .filter((u) => u.role === 'STUDENT' && u.status === 'ACTIVE')
      .filter((u) => u.fullName.toLocaleLowerCase('tr-TR').includes(text) || u.email.includes(text))
      .sort((a, b) => a.fullName.localeCompare(b.fullName, 'tr') || a.id - b.id)
      .slice(0, 10)
      .map((u) => ({ id: u.id, fullName: u.fullName, email: u.email }))
  },

  // The clubs the signed-in user manages (empty for everyone else).
  'GET /api/me/clubs': (_body, token) => {
    const user = userForToken(token)
    return clubs.filter((club) => club.managerId === user.id).sort((a, b) => a.name.localeCompare(b.name, 'tr')).map(summary)
  },

  // COD-158 / US-27: the clubs the signed-in user has joined, A to Z ("My clubs"; empty when none).
  'GET /api/me/joined-clubs': (_body, token) => {
    const user = userForToken(token)
    return clubs
      .filter((club) => memberships.has(membershipKey(club.id, user.id)))
      .sort((a, b) => a.name.localeCompare(b.name, 'tr'))
      .map(summary)
  },

  'POST /api/clubs': (body, token) => {
    requireUniversityAdmin(token)

    const errors: Record<string, string> = {}
    const name = String(body.name ?? '').trim()
    const description = String(body.description ?? '').trim()
    const managerEmail = String(body.managerEmail ?? '').trim()
    if (!name) errors.name = 'Club name is required.'
    else if (name.length > LIMITS.name) errors.name = `Club name can be at most ${LIMITS.name} characters.`
    if (!description) errors.description = 'Description is required.'
    else if (description.length > LIMITS.description) {
      errors.description = `Description can be at most ${LIMITS.description} characters.`
    }
    if (!managerEmail) errors.managerEmail = "Club Manager's e-mail is required."
    if (Object.keys(errors).length) {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Please check the highlighted fields.', errors)
    }

    if (clubs.some((club) => nameKey(club.name) === nameKey(name))) {
      throw new ApiError(409, 'CLUB_NAME_TAKEN', 'A club with this name already exists.', {
        name: 'A club with this name already exists.',
      })
    }

    const manager = clubManager(managerEmail)
    manager.role = 'CLUB_MANAGER'
    const club: MockClub = {
      id: nextId++, managerId: manager.id, name, description, managerName: manager.fullName, createdAt: new Date().toISOString(),
    }
    clubs.push(club)
    return summary(club)
  },

  // COD-18: with the member count and whether the signed-in user is a member.
  'GET /api/clubs/:id': (_body, token, params) => {
    const user = userForToken(token)
    return detail(findClub(params.id), user.id)
  },

  // COD-17: the club's Club Manager creates a club event with a participation quota (1–10000).
  'POST /api/clubs/:id/events': (body, token, params) => {
    const club = requireClubManager(token, params.id)
    const user = userForToken(token)
    const raw = body.capacity
    const capacity = typeof raw === 'number' ? raw : Number.NaN
    let fields: ReturnType<typeof readEventBody> | null = null
    const errors: Record<string, string> = {}
    try {
      fields = readEventBody(body)
    } catch (e) {
      if (!(e instanceof ApiError)) throw e
      Object.assign(errors, e.fieldErrors)
    }
    if (raw === undefined || raw === null || raw === '') errors.capacity = 'Maximum number of participants is required.'
    else if (!Number.isInteger(capacity) || capacity < 1) {
      errors.capacity = 'Maximum number of participants must be at least 1.'
    } else if (capacity > 10_000) errors.capacity = 'Maximum number of participants can be at most 10000.'
    if (Object.keys(errors).length || !fields) {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Please check the highlighted fields.', errors)
    }
    return addClubEvent(fields, club, capacity, user.email)
  },

  // COD-18: join a club; joining twice gives 409 ALREADY_JOINED.
  'POST /api/clubs/:id/membership': (_body, token, params) => {
    const user = requireMemberRole(token)
    const club = findClub(params.id)
    const key = membershipKey(club.id, user.id)
    if (memberships.has(key)) throw new ApiError(409, 'ALREADY_JOINED', 'You are already a member of this club.')
    memberships.add(key)
    return detail(club, user.id)
  },

  // COD-18: leave a club; leaving when not a member is not an error.
  'DELETE /api/clubs/:id/membership': (_body, token, params) => {
    const user = requireMemberRole(token)
    const club = findClub(params.id)
    memberships.delete(membershipKey(club.id, user.id))
    return detail(club, user.id)
  },

  // A new Club Manager: the new student becomes CLUB_MANAGER, the previous one goes back to STUDENT.
  'PUT /api/clubs/:id/manager': (body, token, params) => {
    requireUniversityAdmin(token)
    const club = findClub(params.id)
    const email = String(body.managerEmail ?? '').trim()
    if (!email) throw managerProblem("Club Manager's e-mail is required.")
    const previous = allUsers().find((u) => u.id === club.managerId)
    if (previous && findUser(email) === previous) {
      throw managerProblem('This student is already the Club Manager of this club.')
    }
    const next = clubManager(email)
    if (previous) previous.role = 'STUDENT'
    next.role = 'CLUB_MANAGER'
    Object.assign(club, { managerId: next.id, managerName: next.fullName })
    return summary(club)
  },

  // Edit the name and description (the Club Manager stays). Names stay unique, ignoring case.
  // COD-16: a University Admin, or the club's own Club Manager.
  'PUT /api/clubs/:id': (body, token, params) => {
    const user = userForToken(token)
    if (!hasRole(user, 'UNIVERSITY_ADMIN', 'CLUB_MANAGER')) throw forbidden()
    const club = findClub(params.id)
    if (!hasRole(user, 'UNIVERSITY_ADMIN') && club.managerId !== user.id) throw forbidden()
    const errors: Record<string, string> = {}
    const name = String(body.name ?? '').trim()
    const description = String(body.description ?? '').trim()
    if (!name) errors.name = 'Club name is required.'
    else if (name.length > LIMITS.name) errors.name = `Club name can be at most ${LIMITS.name} characters.`
    if (!description) errors.description = 'Description is required.'
    else if (description.length > LIMITS.description) {
      errors.description = `Description can be at most ${LIMITS.description} characters.`
    }
    if (Object.keys(errors).length) {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Please check the highlighted fields.', errors)
    }
    if (clubs.some((other) => other.id !== club.id && nameKey(other.name) === nameKey(name))) {
      throw new ApiError(409, 'CLUB_NAME_TAKEN', 'A club with this name already exists.', {
        name: 'A club with this name already exists.',
      })
    }
    Object.assign(club, { name, description })
    return summary(club)
  },

  // Delete a club; its Club Manager goes back to STUDENT.
  'DELETE /api/clubs/:id': (_body, token, params) => {
    requireUniversityAdmin(token)
    const club = findClub(params.id)
    const manager = allUsers().find((u) => u.id === club.managerId)
    if (manager) manager.role = 'STUDENT'
    clubs.splice(clubs.indexOf(club), 1)
    // Its announcements, memberships and events go with it, like ON DELETE CASCADE in the database.
    removeClubEvents(club.id)
    for (const key of [...memberships]) if (key.startsWith(`${club.id}:`)) memberships.delete(key)
    for (let i = announcements.length - 1; i >= 0; i--) if (announcements[i].clubId === club.id) announcements.splice(i, 1)
    return undefined
  },

  // COD-16: a club's announcements, newest first; ?page= from 0 and ?size= 1–50 (defaults 0 and 10).
  'GET /api/clubs/:id/announcements': (_body, token, params, ctx) => {
    userForToken(token)
    const club = findClub(params.id)
    const page = Number(ctx.query.get('page') ?? '0')
    const size = Number(ctx.query.get('size') ?? '10')
    const errors: Record<string, string> = {}
    if (!Number.isInteger(page) || page < 0) errors.page = 'page must be a whole number, 0 or more.'
    if (!Number.isInteger(size) || size < 1 || size > MAX_PAGE_SIZE) {
      errors.size = `size must be a whole number from 1 to ${MAX_PAGE_SIZE}.`
    }
    if (Object.keys(errors).length) throw new ApiError(400, 'VALIDATION_FAILED', 'Invalid paging parameters.', errors)

    const sorted = announcements
      .filter((a) => a.clubId === club.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id)
    return {
      content: sorted.slice(page * size, page * size + size),
      page,
      size,
      totalElements: sorted.length,
      totalPages: Math.ceil(sorted.length / size),
    }
  },

  'POST /api/clubs/:id/announcements': (body, token, params) => {
    const club = requireClubManager(token, params.id)
    const announcement: MockAnnouncement = {
      id: nextAnnouncementId++, clubId: club.id, ...announcementFields(body), createdAt: new Date().toISOString(), updatedAt: null,
    }
    announcements.push(announcement)
    return announcement
  },

  // Edited announcements keep their post date, so their place on the page.
  'PUT /api/clubs/:id/announcements/:announcementId': (body, token, params) => {
    const club = requireClubManager(token, params.id)
    const announcement = findAnnouncement(club, params.announcementId)
    Object.assign(announcement, announcementFields(body), { updatedAt: new Date().toISOString() })
    return announcement
  },

  'DELETE /api/clubs/:id/announcements/:announcementId': (_body, token, params) => {
    const club = requireClubManager(token, params.id)
    const announcement = findAnnouncement(club, params.announcementId)
    announcements.splice(announcements.indexOf(announcement), 1)
    return undefined
  },
}
