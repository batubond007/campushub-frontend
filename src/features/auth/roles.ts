import type { Role } from '@/features/auth/types'

/**
 * True when `role` is one of `allowed`. A Developer Admin (COD-133) has every role, like on the backend.
 * Only decides what the screens show: the backend checks the role on every request.
 */
export function hasRole(role: Role | undefined, ...allowed: Role[]) {
  return role === 'DEVELOPER_ADMIN' || (role !== undefined && allowed.includes(role))
}

/** University Admins manage campus events and clubs. */
export function isUniversityAdmin(role: Role | undefined) {
  return hasRole(role, 'UNIVERSITY_ADMIN')
}
