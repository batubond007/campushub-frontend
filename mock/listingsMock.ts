import { hasRole, userForToken } from './authMock'
import { ApiError, type Routes } from './shared'

// Mock of the backend's /api/listings endpoints (COD-23 / US-15, COD-24 / US-16).
// Every signed-in user lists the open listings (newest first, searched by keyword in the title or description) and
// opens one; Students and Club Managers create them, and only the owner closes one.

type ListingType = 'SECOND_HAND' | 'LOST' | 'FOUND'

interface MockListing {
  id: number
  type: ListingType
  title: string
  description: string
  ownerId: number
  ownerName: string
  createdAt: string
  closedAt: string | null
}

let nextId = 1
const listings: MockListing[] = []

const TYPES: ListingType[] = ['SECOND_HAND', 'LOST', 'FOUND']
const LIMITS = { title: 100, description: 1000, query: 100 } as const
const DEFAULT_PAGE_SIZE = 20
const MAX_PAGE_SIZE = 50

function findListing(id: string) {
  const listing = listings.find((l) => l.id === Number(id))
  if (!listing) throw new ApiError(404, 'NOT_FOUND', 'This listing could not be found. It may have been removed.')
  return listing
}

/** What the list sends: the owner's id stays inside the mock. */
const summary = ({ id, type, title, description, ownerName, createdAt }: MockListing) => ({
  id,
  type,
  title,
  description,
  ownerName,
  createdAt,
})

const detail = (listing: MockListing, userId: number) => ({
  ...summary(listing),
  closedAt: listing.closedAt,
  closed: listing.closedAt !== null,
  mine: listing.ownerId === userId,
})

export const listingRoutes: Routes = {
  // Open listings, newest first; ?q= searches the title and description; ?page= from 0 and ?size= 1–50 (defaults
  // 0 and 20), like GET /api/events.
  'GET /api/listings': (_body, token, _params, ctx) => {
    userForToken(token)
    const query = (ctx.query.get('q') ?? '').trim().toLowerCase()
    const page = Number(ctx.query.get('page') ?? '0')
    const size = Number(ctx.query.get('size') ?? String(DEFAULT_PAGE_SIZE))
    const errors: Record<string, string> = {}
    if ((ctx.query.get('q') ?? '').length > LIMITS.query) errors.q = 'The search text can be at most 100 characters.'
    if (!Number.isInteger(page) || page < 0) errors.page = 'page must be a whole number, 0 or more.'
    if (!Number.isInteger(size) || size < 1 || size > MAX_PAGE_SIZE) {
      errors.size = `size must be a whole number from 1 to ${MAX_PAGE_SIZE}.`
    }
    if (Object.keys(errors).length) throw new ApiError(400, 'VALIDATION_FAILED', 'Invalid list parameters.', errors)

    const found = listings
      .filter((l) => l.closedAt === null)
      .filter((l) => !query || l.title.toLowerCase().includes(query) || l.description.toLowerCase().includes(query))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id)
    return {
      content: found.slice(page * size, page * size + size).map(summary),
      page,
      size,
      totalElements: found.length,
      totalPages: Math.ceil(found.length / size),
    }
  },

  'POST /api/listings': (body, token) => {
    const user = userForToken(token)
    if (!hasRole(user, 'STUDENT', 'CLUB_MANAGER')) {
      throw new ApiError(403, 'FORBIDDEN', 'You do not have permission to do this.')
    }

    const errors: Record<string, string> = {}
    const type = body.type
    const title = String(body.title ?? '').trim()
    const description = String(body.description ?? '').trim()
    if (type === undefined || type === null) errors.type = 'Type is required.'
    else if (!TYPES.includes(type as ListingType)) errors.type = 'Type must be second-hand, lost or found.'
    if (!title) errors.title = 'Title is required.'
    else if (title.length > LIMITS.title) errors.title = `Title can be at most ${LIMITS.title} characters.`
    if (!description) errors.description = 'Description is required.'
    else if (description.length > LIMITS.description) {
      errors.description = `Description can be at most ${LIMITS.description} characters.`
    }
    if (Object.keys(errors).length) {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Please check the highlighted fields.', errors)
    }

    const listing: MockListing = {
      id: nextId++,
      type: type as ListingType,
      title,
      description,
      ownerId: user.id,
      ownerName: user.fullName,
      createdAt: new Date().toISOString(),
      closedAt: null,
    }
    listings.push(listing)
    return detail(listing, user.id)
  },

  'GET /api/listings/:id': (_body, token, params) => {
    const user = userForToken(token)
    return detail(findListing(params.id), user.id)
  },

  // AC-02: only the owner; closing again changes nothing.
  'POST /api/listings/:id/close': (_body, token, params) => {
    const user = userForToken(token)
    const listing = findListing(params.id)
    if (listing.ownerId !== user.id) throw new ApiError(403, 'FORBIDDEN', 'You do not have permission to do this.')
    listing.closedAt ??= new Date().toISOString()
    return detail(listing, user.id)
  },
}
