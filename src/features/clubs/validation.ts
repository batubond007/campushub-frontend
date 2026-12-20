// Client-side checks for the Create club form (COD-119). The backend checks everything again,
// including whether the e-mail belongs to a verified student.

export interface ClubFormValues {
  name: string
  description: string
  managerEmail: string
}

export type ClubFormErrors = Partial<Record<keyof ClubFormValues, string>>

export const CLUB_LIMITS = { name: 100, description: 1000 } as const

/** Name and description: Create club and Edit club. */
export function validateClubDetails(values: Pick<ClubFormValues, 'name' | 'description'>): ClubFormErrors {
  const errors: ClubFormErrors = {}
  const name = values.name.trim()
  const description = values.description.trim()

  if (!name) errors.name = 'Please enter a club name.'
  else if (name.length > CLUB_LIMITS.name) errors.name = `Club name can be at most ${CLUB_LIMITS.name} characters.`

  if (!description) errors.description = 'Please enter a description.'
  else if (description.length > CLUB_LIMITS.description) {
    errors.description = `Description can be at most ${CLUB_LIMITS.description} characters.`
  }
  return errors
}

/** The Club Manager's e-mail: Create club and Change Club Manager. Undefined when it is fine. */
export function validateManagerEmail(value: string): string | undefined {
  const email = value.trim().toLowerCase()
  if (!email) return 'Please choose the Club Manager.'
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) return 'Pick a student from the list, or type their full METU e-mail.'
  if (!email.endsWith('@metu.edu.tr')) return 'Club Managers are students: use a @metu.edu.tr address.'
  return undefined
}

export function validateClub(values: ClubFormValues): ClubFormErrors {
  const errors = validateClubDetails(values)
  const managerEmail = validateManagerEmail(values.managerEmail)
  if (managerEmail) errors.managerEmail = managerEmail
  return errors
}

// COD-16: the Club Manager's announcement form (post and edit). Same limits as the backend.

export interface AnnouncementFormValues {
  title: string
  body: string
}

export type AnnouncementFormErrors = Partial<Record<keyof AnnouncementFormValues, string>>

export const ANNOUNCEMENT_LIMITS = { title: 120, body: 2000 } as const

export function validateAnnouncement(values: AnnouncementFormValues): AnnouncementFormErrors {
  const errors: AnnouncementFormErrors = {}
  const title = values.title.trim()
  const body = values.body.trim()

  if (!title) errors.title = 'Please enter a title.'
  else if (title.length > ANNOUNCEMENT_LIMITS.title) {
    errors.title = `Title can be at most ${ANNOUNCEMENT_LIMITS.title} characters.`
  }

  if (!body) errors.body = 'Please write the announcement.'
  else if (body.length > ANNOUNCEMENT_LIMITS.body) {
    errors.body = `Text can be at most ${ANNOUNCEMENT_LIMITS.body} characters.`
  }
  return errors
}
