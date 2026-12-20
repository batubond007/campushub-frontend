import { allUsers, findUser, hasRole, userForToken } from './authMock'
import { ApiError, type Routes } from './shared'

// Mock of the backend's /api/clubs endpoints (COD-119 / US-23).
// Every signed-in user can list clubs and open one; only a University Admin can create, edit and delete one and
// change its Club Manager. A Club Manager must be a verified student; their role becomes CLUB_MANAGER, and goes
// back to STUDENT when the club gets another manager or is deleted.

interface MockClub {
  id: number
  managerId: number
  name: string
  description: string
  managerName: string
  createdAt: string
}

let nextId = 1
const clubs: MockClub[] = []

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

  'GET /api/clubs/:id': (_body, token, params) => {
    userForToken(token)
    return summary(findClub(params.id))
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
  'PUT /api/clubs/:id': (body, token, params) => {
    requireUniversityAdmin(token)
    const club = findClub(params.id)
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
    return undefined
  },
}
