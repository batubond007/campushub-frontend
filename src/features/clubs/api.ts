import type { ChangeManagerRequest, Club, CreateClubRequest, ManagerCandidate, UpdateClubRequest } from '@/features/clubs/types'
import type { Page } from '@/features/events/types'
import { http } from '@/lib/http'

/** One page of clubs, A to Z. `page` counts from 0. */
export function listClubs(page: number, size: number) {
  return http<Page<Club>>(`/api/clubs?page=${page}&size=${size}`, undefined, { auth: true })
}

/**
 * University Admins only; the backend answers 403 for everyone else. The student given as managerEmail becomes
 * the Club Manager. Errors: VALIDATION_FAILED with fieldErrors (also for the manager e-mail), 409 CLUB_NAME_TAKEN.
 */
export function createClub(body: CreateClubRequest) {
  return http<Club>('/api/clubs', { method: 'POST', body: JSON.stringify(body) }, { auth: true })
}

/**
 * University Admins only: verified students without a club whose name or e-mail contains `text`
 * (empty = the first ones A to Z), at most 10.
 */
export function searchManagerCandidates(text: string) {
  return http<ManagerCandidate[]>(`/api/clubs/manager-candidates?q=${encodeURIComponent(text)}`, undefined, { auth: true })
}

/** The clubs the signed-in user manages as Club Manager (empty for everyone else). */
export function listMyClubs() {
  return http<Club[]>('/api/me/clubs', undefined, { auth: true })
}

/** One club. 404 when it does not exist. */
export function getClub(id: string) {
  return http<Club>(`/api/clubs/${encodeURIComponent(id)}`, undefined, { auth: true })
}

/**
 * University Admins only: the student in managerEmail becomes the Club Manager and the previous one goes back to
 * Student. Errors: 404, VALIDATION_FAILED with fieldErrors.managerEmail.
 */
export function changeClubManager(id: number, body: ChangeManagerRequest) {
  return http<Club>(`/api/clubs/${id}/manager`, { method: 'PUT', body: JSON.stringify(body) }, { auth: true })
}

/** University Admins only: new name and description. Errors: 404, VALIDATION_FAILED, 409 CLUB_NAME_TAKEN. */
export function updateClub(id: number, body: UpdateClubRequest) {
  return http<Club>(`/api/clubs/${id}`, { method: 'PUT', body: JSON.stringify(body) }, { auth: true })
}

/** University Admins only: removes the club; its Club Manager goes back to Student. */
export function deleteClub(id: number) {
  return http<void>(`/api/clubs/${id}`, { method: 'DELETE' }, { auth: true })
}
