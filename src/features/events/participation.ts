import type { Role } from '@/features/auth/types'

/** COD-15: Students and Club Managers join events; University Admins organise them and do not join. */
export function canJoinEvents(role: Role | undefined) {
  return role === 'STUDENT' || role === 'CLUB_MANAGER'
}
