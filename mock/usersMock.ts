import { allUsers, hasRole, revokeAll, roleOf, userForToken, type MockUser, type Role } from './authMock'
import { ApiError, type Routes } from './shared'

// Mock of the backend's /api/users endpoints (COD-13 / US-05): user and role management for System Admins (and
// Developer Admins, COD-133). Same rules as the backend: only Student, University Admin and System Admin can be given
// here (Club Managers are assigned on the club pages, so their role is not changed here); nobody changes their own
// account, a Developer Admin's or an unverified one; a disabled account can be enabled again, and disabling ends every
// session of the user.

const DEFAULT_PAGE_SIZE = 20
const MAX_PAGE_SIZE = 50
const ASSIGNABLE_ROLES: Role[] = ['STUDENT', 'UNIVERSITY_ADMIN', 'SYSTEM_ADMIN']

function requireSystemAdmin(token: string | null) {
  const user = userForToken(token)
  if (!hasRole(user, 'SYSTEM_ADMIN')) throw new ApiError(403, 'FORBIDDEN', 'You do not have permission to do this.')
  return user
}

/** What the API sends: the stored role, and whether the account is a Developer Admin. */
const account = (user: MockUser) => ({
  id: user.id,
  fullName: user.fullName,
  email: user.email,
  role: user.role,
  status: user.status,
  developerAdmin: roleOf(user) === 'DEVELOPER_ADMIN',
  createdAt: user.createdAt,
})

const fieldProblem = (field: string, message: string) =>
  new ApiError(400, 'VALIDATION_FAILED', 'Please check the highlighted fields.', { [field]: message })

/** The account to change; refused for the admin's own account, Developer Admins and unverified accounts. */
function changeable(admin: MockUser, id: string) {
  const user = allUsers().find((u) => u.id === Number(id))
  if (!user) throw new ApiError(404, 'NOT_FOUND', 'This user could not be found.')
  if (user.id === admin.id) {
    throw new ApiError(409, 'CANNOT_CHANGE_OWN_ACCOUNT', 'You cannot change your own role or disable your own account.')
  }
  if (roleOf(user) === 'DEVELOPER_ADMIN') {
    throw new ApiError(
      409,
      'DEVELOPER_ADMIN_ACCOUNT',
      'Developer Admin accounts are managed in the server configuration and cannot be changed here.',
    )
  }
  if (user.status === 'PENDING_VERIFICATION') {
    throw new ApiError(409, 'ACCOUNT_NOT_VERIFIED', 'This user has not verified their e-mail yet.')
  }
  return user
}

export const userRoutes: Routes = {
  // Name or e-mail contains ?q= (any letter case; empty = all), A to Z; ?page= from 0, ?size= 1–50 (defaults 0, 20).
  'GET /api/users': (_body, token, _params, ctx) => {
    requireSystemAdmin(token)
    const page = Number(ctx.query.get('page') ?? '0')
    const size = Number(ctx.query.get('size') ?? String(DEFAULT_PAGE_SIZE))
    const errors: Record<string, string> = {}
    if (!Number.isInteger(page) || page < 0) errors.page = 'page must be a whole number, 0 or more.'
    if (!Number.isInteger(size) || size < 1 || size > MAX_PAGE_SIZE) {
      errors.size = `size must be a whole number from 1 to ${MAX_PAGE_SIZE}.`
    }
    if (Object.keys(errors).length) throw new ApiError(400, 'VALIDATION_FAILED', 'Please check the highlighted fields.', errors)

    const needle = (ctx.query.get('q') ?? '').trim().toLowerCase()
    const found = allUsers()
      .filter((u) => u.fullName.toLowerCase().includes(needle) || u.email.includes(needle))
      .sort((a, b) => a.fullName.localeCompare(b.fullName, 'tr') || a.id - b.id)
    return {
      content: found.slice(page * size, page * size + size).map(account),
      page,
      size,
      totalElements: found.length,
      totalPages: Math.ceil(found.length / size),
    }
  },

  'PUT /api/users/:id/role': (body, token, params) => {
    const admin = requireSystemAdmin(token)
    const role = body.role
    if (role === 'CLUB_MANAGER') {
      throw fieldProblem('role', "The Club Manager role is given on the club pages, when a University Admin assigns a club's manager.")
    }
    if (role === 'DEVELOPER_ADMIN') {
      throw fieldProblem('role', 'The Developer Admin role comes from the server configuration and cannot be given here.')
    }
    if (!ASSIGNABLE_ROLES.includes(role as Role)) throw fieldProblem('role', 'Role is required.')
    const user = changeable(admin, params.id)
    if (user.role === 'CLUB_MANAGER') {
      throw new ApiError(
        409,
        'USER_MANAGES_CLUB',
        'This user manages a club. A University Admin must give the club another Club Manager first.',
      )
    }
    user.role = role as Role
    return account(user)
  },

  'PUT /api/users/:id/status': (body, token, params) => {
    const admin = requireSystemAdmin(token)
    const status = body.status
    if (status !== 'ACTIVE' && status !== 'DISABLED') throw fieldProblem('status', 'Status must be ACTIVE or DISABLED.')
    const user = changeable(admin, params.id)
    if (status === 'DISABLED' && user.status !== 'DISABLED') revokeAll(user.email)
    user.status = status
    return account(user)
  },
}
