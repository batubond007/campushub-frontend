// Shapes of the backend's /api/listings endpoints (COD-23 / US-15, COD-24 / US-16).

/** What a listing is for: a second-hand item, or something lost or found. Same values as the backend. */
export type ListingType = 'SECOND_HAND' | 'LOST' | 'FOUND'

/** A listing in the list (only open listings are listed). */
export interface Listing {
  id: number
  type: ListingType
  title: string
  description: string
  /** Full name of the student who created the listing. */
  ownerName: string
  createdAt: string
}

/** One listing's page, and the answer to create and close. */
export interface ListingDetail extends Listing {
  /** When the owner closed it; null while it is open. */
  closedAt: string | null
  closed: boolean
  /** True when the signed-in user is the owner, the only one who can close it. */
  mine: boolean
}

export interface CreateListingRequest {
  type: ListingType
  title: string
  description: string
}
