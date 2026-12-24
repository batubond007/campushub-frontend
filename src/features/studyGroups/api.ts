import type { Page } from '@/features/events/types'
import type { CreateStudyGroupRequest, StudyGroup, StudyGroupDetail } from '@/features/studyGroups/types'
import { http } from '@/lib/http'

/** One page of study groups, newest first. `page` counts from 0. */
export function listStudyGroups(page: number, size: number) {
  return http<Page<StudyGroup>>(`/api/study-groups?page=${page}&size=${size}`, undefined, { auth: true })
}

/**
 * Students and Club Managers only; the backend answers 403 for everyone else. The creator becomes the group's
 * first member. Errors: VALIDATION_FAILED with fieldErrors name, course, description.
 */
export function createStudyGroup(body: CreateStudyGroupRequest) {
  return http<StudyGroupDetail>('/api/study-groups', { method: 'POST', body: JSON.stringify(body) }, { auth: true })
}

/** One study group; every signed-in user. 404 when it does not exist. */
export function getStudyGroup(id: string) {
  return http<StudyGroupDetail>(`/api/study-groups/${encodeURIComponent(id)}`, undefined, { auth: true })
}
