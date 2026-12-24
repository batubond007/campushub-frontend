import { hasRole } from '@/features/auth/roles'
import type { Role } from '@/features/auth/types'

/** COD-15: Students and Club Managers join events; University Admins organise them and do not join. */
export function canJoinEvents(role: Role | undefined) {
  return hasRole(role, 'STUDENT', 'CLUB_MANAGER')
}

/** COD-17: "3 of 25 places left" for a club event with a quota; nothing for events without a limit. */
export function placesText(placesLeft: number | null, capacity: number | null) {
  if (placesLeft === null || capacity === null) return null
  if (placesLeft === 0) return `Full · all ${capacity} places are taken`
  return `${placesLeft} of ${capacity} ${capacity === 1 ? 'place' : 'places'} left`
}
