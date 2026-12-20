import type { Role } from '@/features/auth/types'

/** How each role is named on the screens. */
export const ROLE_LABELS: Record<Role, string> = {
  STUDENT: 'Student',
  CLUB_MANAGER: 'Club Manager',
  UNIVERSITY_ADMIN: 'University Admin',
  SYSTEM_ADMIN: 'System Admin',
  DEVELOPER_ADMIN: 'Developer Admin',
}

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
