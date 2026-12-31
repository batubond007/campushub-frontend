import { hasRole } from '@/features/auth/roles'
import type { Role } from '@/features/auth/types'
import type { ListingType } from '@/features/listings/types'

// Client-side checks for the Create listing form (COD-23, AC-01). The backend checks everything again.

/** How each type is named on the screens, in the order of the type picker. */
export const LISTING_TYPE_LABELS: Record<ListingType, string> = {
  SECOND_HAND: 'Second-hand',
  LOST: 'Lost',
  FOUND: 'Found',
}

export interface ListingFormValues {
  /** Empty until the student picks a type. */
  type: ListingType | ''
  title: string
  description: string
}

export type ListingFormErrors = Partial<Record<keyof ListingFormValues, string>>

export const LISTING_LIMITS = { title: 100, description: 1000 } as const

/** AC-01: type, title and description are required; title and description have the backend's maximum lengths. */
export function validateListing(values: ListingFormValues): ListingFormErrors {
  const errors: ListingFormErrors = {}
  if (!values.type) errors.type = 'Please choose a type.'

  const title = values.title.trim()
  if (!title) errors.title = 'Please enter a title.'
  else if (title.length > LISTING_LIMITS.title) {
    errors.title = `Title can be at most ${LISTING_LIMITS.title} characters.`
  }

  const description = values.description.trim()
  if (!description) errors.description = 'Please enter a description.'
  else if (description.length > LISTING_LIMITS.description) {
    errors.description = `Description can be at most ${LISTING_LIMITS.description} characters.`
  }
  return errors
}

/** COD-23: Students and Club Managers (who are students too) create listings; admins do not. */
export function canCreateListings(role: Role | undefined) {
  return hasRole(role, 'STUDENT', 'CLUB_MANAGER')
}
