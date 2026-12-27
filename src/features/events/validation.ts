// Client-side checks for the Create event form (COD-118). The backend checks everything again.

export interface EventFormValues {
  title: string
  description: string
  location: string
  startDate: string // yyyy-mm-dd from <input type="date">
  startTime: string // hh:mm from <input type="time">
  endDate: string // may be a later day: events can run past midnight or over several days
  endTime: string
  /** COD-160: optional; shown on the event page under the organizer's name. */
  contactEmail?: string
}

export type EventFormErrors = Partial<Record<keyof EventFormValues, string>>

export const LIMITS = { title: 120, description: 2000, location: 200 } as const

/** COD-160: the longest contact e-mail the backend stores. */
export const CONTACT_EMAIL_MAX = 254

/** COD-160: something@domain.tld, without spaces (the backend uses the same rule). */
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

/** Joins a date and a time typed in the student's own time zone into one Date. */
export function toDate(date: string, time: string) {
  const [y, m, d] = date.split('-').map(Number)
  const [h, min] = time.split(':').map(Number)
  return new Date(y, m - 1, d, h, min)
}

/** Today as yyyy-mm-dd in local time, for the date picker's min. */
export function todayString() {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function validateEvent(values: EventFormValues): EventFormErrors {
  const errors: EventFormErrors = {}

  const text = (field: keyof typeof LIMITS, label: string) => {
    const value = values[field].trim()
    if (!value) errors[field] = `Please enter a ${label.toLowerCase()}.`
    else if (value.length > LIMITS[field]) errors[field] = `${label} can be at most ${LIMITS[field]} characters.`
  }
  text('title', 'Title')
  text('description', 'Description')
  text('location', 'Location')

  // yyyy-mm-dd strings compare correctly as text.
  if (!values.startDate) errors.startDate = 'Please choose a start date.'
  else if (values.startDate < todayString()) errors.startDate = 'The start date cannot be in the past.'
  if (!values.startTime) errors.startTime = 'Please choose a start time.'

  if (!values.endDate) errors.endDate = 'Please choose an end date.'
  else if (values.startDate && values.endDate < values.startDate) {
    errors.endDate = 'The end date cannot be before the start date.'
  }
  if (!values.endTime) errors.endTime = 'Please choose an end time.'

  if (values.startDate && values.startTime && !errors.startDate) {
    if (toDate(values.startDate, values.startTime).getTime() <= Date.now()) {
      errors.startTime = 'The start time has already passed.'
    }
  }
  // COD-160: the contact e-mail may stay empty.
  const contactEmail = (values.contactEmail ?? '').trim()
  if (contactEmail.length > CONTACT_EMAIL_MAX) {
    errors.contactEmail = `The contact e-mail can be at most ${CONTACT_EMAIL_MAX} characters.`
  } else if (contactEmail && !EMAIL.test(contactEmail)) {
    errors.contactEmail = 'Please enter a valid e-mail address.'
  }

  const complete = values.startDate && values.startTime && values.endDate && values.endTime
  if (complete && !errors.endDate) {
    if (toDate(values.endDate, values.endTime) <= toDate(values.startDate, values.startTime)) {
      errors.endTime = 'The event must end after it starts.'
    }
  }

  return errors
}

/** Splits an ISO time from the API into the form's local yyyy-mm-dd and hh:mm, for editing an event. */
export function fromIso(iso: string) {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  }
}

// COD-17: the participation quota of a club event (same limits as the backend).
export const CAPACITY_LIMITS = { min: 1, max: 10_000 } as const

/**
 * The "Maximum participants" field: a whole number from 1 to 10000. COD-159: when a club event is edited, also not
 * below `joined`, the students who have already joined. Undefined when it is fine.
 */
export function validateCapacity(value: string, joined = 0): string | undefined {
  const text = value.trim()
  if (!text) return 'Please enter the maximum number of participants.'
  // COD-151: a negative number is whole too; the minimum below gives the right reason.
  if (!/^-?\d+$/.test(text)) return 'Please enter a whole number.'
  const n = Number(text)
  if (n < CAPACITY_LIMITS.min) return 'At least 1 participant must be able to join.'
  if (n > CAPACITY_LIMITS.max) return `The maximum is ${CAPACITY_LIMITS.max.toLocaleString('en-GB')} participants.`
  if (n < joined) {
    return `The maximum number of participants cannot be lower than the number who have already joined (${joined}).`
  }
  return undefined
}
