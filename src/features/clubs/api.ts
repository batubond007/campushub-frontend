import type {
  Announcement,
  AnnouncementRequest,
  ChangeManagerRequest,
  Club,
  CreateClubRequest,
  ManagerCandidate,
  UpdateClubRequest,
} from '@/features/clubs/types'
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

/**
 * A University Admin, or the club's own Club Manager (COD-16): new name and description. Everyone else, also the
 * manager of another club, gets 403. Errors: 404, VALIDATION_FAILED, 409 CLUB_NAME_TAKEN.
 */
export function updateClub(id: number, body: UpdateClubRequest) {
  return http<Club>(`/api/clubs/${id}`, { method: 'PUT', body: JSON.stringify(body) }, { auth: true })
}

/** University Admins only: removes the club; its Club Manager goes back to Student. */
export function deleteClub(id: number) {
  return http<void>(`/api/clubs/${id}`, { method: 'DELETE' }, { auth: true })
}

/** COD-16: one page of a club's announcements, newest first. `page` counts from 0. 404 when the club does not exist. */
export function listAnnouncements(clubId: number, page: number, size: number) {
  return http<Page<Announcement>>(`/api/clubs/${clubId}/announcements?page=${page}&size=${size}`, undefined, { auth: true })
}

/** COD-16: the club's own Club Manager posts an announcement (403 for everyone else). Errors: 404, VALIDATION_FAILED. */
export function createAnnouncement(clubId: number, body: AnnouncementRequest) {
  return http<Announcement>(`/api/clubs/${clubId}/announcements`, { method: 'POST', body: JSON.stringify(body) }, { auth: true })
}

/** COD-16: the club's own Club Manager edits an announcement; it keeps its place. Errors: 403, 404, VALIDATION_FAILED. */
export function updateAnnouncement(clubId: number, id: number, body: AnnouncementRequest) {
  return http<Announcement>(
    `/api/clubs/${clubId}/announcements/${id}`,
    { method: 'PUT', body: JSON.stringify(body) },
    { auth: true },
  )
}

/** COD-16: the club's own Club Manager deletes an announcement. Errors: 403, 404. */
export function deleteAnnouncement(clubId: number, id: number) {
  return http<void>(`/api/clubs/${clubId}/announcements/${id}`, { method: 'DELETE' }, { auth: true })
}
