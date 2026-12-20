import { hasRole } from '@/features/auth/roles'
import type { Role } from '@/features/auth/types'

/** COD-18: Students and Club Managers join clubs, like events (COD-15); admins do not. */
export function canJoinClubs(role: Role | undefined) {
  return hasRole(role, 'STUDENT', 'CLUB_MANAGER')
}

/** "No members yet", "1 member", "12 members". */
export function memberCountText(count: number) {
  if (count === 0) return 'No members yet.'
  return count === 1 ? '1 member' : `${count} members`
}
