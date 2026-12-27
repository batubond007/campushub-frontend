import { hasRole } from '@/features/auth/roles'
import type { Role } from '@/features/auth/types'

// Client-side checks for the Create study group form (COD-19, AC-01). The backend checks everything again.

export interface StudyGroupFormValues {
  name: string
  course: string
  description: string
}

export type StudyGroupFormErrors = Partial<Record<keyof StudyGroupFormValues, string>>

export const STUDY_GROUP_LIMITS = { name: 100, course: 100, description: 1000 } as const

export function validateStudyGroup(values: StudyGroupFormValues): StudyGroupFormErrors {
  const errors: StudyGroupFormErrors = {}
  const check = (field: keyof StudyGroupFormValues, missing: string, label: string) => {
    const value = values[field].trim()
    if (!value) errors[field] = missing
    else if (value.length > STUDY_GROUP_LIMITS[field]) {
      errors[field] = `${label} can be at most ${STUDY_GROUP_LIMITS[field]} characters.`
    }
  }
  check('name', 'Please enter a group name.', 'Group name')
  check('course', 'Please enter a course or topic.', 'Course or topic')
  check('description', 'Please enter a description.', 'Description')
  return errors
}

/** COD-19: Students and Club Managers (who are students too) create study groups; admins do not. */
export function canCreateStudyGroups(role: Role | undefined) {
  return hasRole(role, 'STUDENT', 'CLUB_MANAGER')
}
