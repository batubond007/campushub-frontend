import { allUsers, userForToken } from './authMock'
import { ApiError, type Routes } from './shared'

// Mock of the backend's /api/study-groups endpoints (COD-19).
// Every signed-in user can list study groups and open one; Students and Club Managers create them and become
// their first member. Names do not have to be unique.

interface MockStudyGroup {
  id: number
  name: string
  course: string
  description: string
  creatorName: string
  createdAt: string
  /** User ids in the order they joined; the creator first. */
  memberIds: number[]
}

let nextId = 1
const groups: MockStudyGroup[] = []

const LIMITS = { name: 100, course: 100, description: 1000 } as const
const DEFAULT_PAGE_SIZE = 20
const MAX_PAGE_SIZE = 50

function requireStudent(token: string | null) {
  const user = userForToken(token)
  if (user.role !== 'STUDENT' && user.role !== 'CLUB_MANAGER') {
    throw new ApiError(403, 'FORBIDDEN', 'You do not have permission to do this.')
  }
  return user
}

function findGroup(id: string) {
  const group = groups.find((g) => g.id === Number(id))
  if (!group) throw new ApiError(404, 'NOT_FOUND', 'This study group could not be found. It may have been removed.')
  return group
}

/** What the list sends: member ids stay inside the mock. */
const summary = ({ memberIds, ...group }: MockStudyGroup) => ({ ...group, memberCount: memberIds.length })

function detail(group: MockStudyGroup, userId: number) {
  const names = new Map(allUsers().map((u) => [u.id, u.fullName]))
  return {
    ...summary(group),
    members: group.memberIds.map((id) => names.get(id) ?? 'Unknown student'),
    member: group.memberIds.includes(userId),
  }
}

export const studyGroupRoutes: Routes = {
  // Newest first; ?page= from 0 and ?size= 1–50 (defaults 0 and 20), like GET /api/events.
  'GET /api/study-groups': (_body, token, _params, ctx) => {
    userForToken(token)
    const page = Number(ctx.query.get('page') ?? '0')
    const size = Number(ctx.query.get('size') ?? String(DEFAULT_PAGE_SIZE))
    const errors: Record<string, string> = {}
    if (!Number.isInteger(page) || page < 0) errors.page = 'page must be a whole number, 0 or more.'
    if (!Number.isInteger(size) || size < 1 || size > MAX_PAGE_SIZE) {
      errors.size = `size must be a whole number from 1 to ${MAX_PAGE_SIZE}.`
    }
    if (Object.keys(errors).length) throw new ApiError(400, 'VALIDATION_FAILED', 'Invalid paging parameters.', errors)

    const sorted = [...groups].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id)
    return {
      content: sorted.slice(page * size, page * size + size).map(summary),
      page,
      size,
      totalElements: sorted.length,
      totalPages: Math.ceil(sorted.length / size),
    }
  },

  'POST /api/study-groups': (body, token) => {
    const user = requireStudent(token)

    const errors: Record<string, string> = {}
    const name = String(body.name ?? '').trim()
    const course = String(body.course ?? '').trim()
    const description = String(body.description ?? '').trim()
    if (!name) errors.name = 'Group name is required.'
    else if (name.length > LIMITS.name) errors.name = `Group name can be at most ${LIMITS.name} characters.`
    if (!course) errors.course = 'Course or topic is required.'
    else if (course.length > LIMITS.course) errors.course = `Course or topic can be at most ${LIMITS.course} characters.`
    if (!description) errors.description = 'Description is required.'
    else if (description.length > LIMITS.description) {
      errors.description = `Description can be at most ${LIMITS.description} characters.`
    }
    if (Object.keys(errors).length) {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Please check the highlighted fields.', errors)
    }

    const group: MockStudyGroup = {
      id: nextId++,
      name,
      course,
      description,
      creatorName: user.fullName,
      createdAt: new Date().toISOString(),
      memberIds: [user.id], // AC-02: the creator is the first member
    }
    groups.push(group)
    return detail(group, user.id)
  },

  'GET /api/study-groups/:id': (_body, token, params) => {
    const user = userForToken(token)
    return detail(findGroup(params.id), user.id)
  },
}
