import { hasRole } from '@/features/auth/roles'
import type { Role } from '@/features/auth/types'
import type { EventDetail } from '@/features/events/types'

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

const JOIN_CLOSES_MS = 12 * 60 * 60 * 1000

/**
 * COD-149: what the cancel dialog says about joining again. `joinable` is from when the page was loaded, so the
 * clock is checked too: the page may have been open since before the 12-hour limit.
 */
export function rejoinText(event: Pick<EventDetail, 'joinable' | 'startTime' | 'capacity'>, now = Date.now()) {
  if (!event.joinable || now >= new Date(event.startTime).getTime() - JOIN_CLOSES_MS) {
    return 'Joining is already closed, so you will not be able to join this event again.'
  }
  return event.capacity === null
    ? 'You can join again until 12 hours before the event starts.'
    : 'You can join again until 12 hours before the event starts, if there is still a place.'
}
