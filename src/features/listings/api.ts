import type { Page } from '@/features/events/types'
import type { CreateListingRequest, Listing, ListingDetail } from '@/features/listings/types'
import { http } from '@/lib/http'

/**
 * COD-24: one page of open listings, newest first; every signed-in user. With `query`, only those whose title or
 * description contains it (ignoring case). `page` counts from 0.
 */
export function listListings(query: string, page: number, size: number) {
  const params = new URLSearchParams({ page: String(page), size: String(size) })
  if (query) params.set('q', query)
  return http<Page<Listing>>(`/api/listings?${params}`, undefined, { auth: true })
}

/**
 * COD-23: Students and Club Managers only; the backend answers 403 for everyone else.
 * Errors: VALIDATION_FAILED with fieldErrors type, title, description.
 */
export function createListing(body: CreateListingRequest) {
  return http<ListingDetail>('/api/listings', { method: 'POST', body: JSON.stringify(body) }, { auth: true })
}

/** One listing; every signed-in user (a closed one too). 404 when it does not exist. */
export function getListing(id: string) {
  return http<ListingDetail>(`/api/listings/${encodeURIComponent(id)}`, undefined, { auth: true })
}

/** COD-23: only the owner closes their listing (403 for everyone else); closing again changes nothing. */
export function closeListing(id: number) {
  return http<ListingDetail>(`/api/listings/${id}/close`, { method: 'POST' }, { auth: true })
}
