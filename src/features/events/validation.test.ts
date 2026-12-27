import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { validateEvent, type EventFormValues } from '@/features/events/validation'

// COD-142 (review finding 4): the rules of the Create event form (COD-118) that a University Admin sees before sending.

// "Now" is fixed, so the tests do not depend on the day they run.
beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 20, 12, 0)) // 20 December 2026, 12:00 local time
})

afterEach(() => {
  vi.useRealTimers()
})

const event: EventFormValues = {
  title: 'Robotics Demo Day',
  description: 'Robots built by students',
  location: 'Culture and Convention Center',
  startDate: '2026-12-24',
  startTime: '14:00',
  endDate: '2026-12-24',
  endTime: '16:00',
}

describe('Create event form (COD-118)', () => {
  it('accepts a future event that ends after it starts', () => {
    expect(validateEvent(event)).toEqual({})
  })

  it('asks for the title, description, location, dates and times', () => {
    const empty = { title: ' ', description: '', location: '', startDate: '', startTime: '', endDate: '', endTime: '' }
    expect(validateEvent(empty)).toEqual({
      title: 'Please enter a title.',
      description: 'Please enter a description.',
      location: 'Please enter a location.',
      startDate: 'Please choose a start date.',
      startTime: 'Please choose a start time.',
      endDate: 'Please choose an end date.',
      endTime: 'Please choose an end time.',
    })
  })

  it('checks the optional contact e-mail (COD-160)', () => {
    expect(validateEvent({ ...event, contactEmail: '' })).toEqual({})
    expect(validateEvent({ ...event, contactEmail: ' robotics@metu.edu.tr ' })).toEqual({})
    expect(validateEvent({ ...event, contactEmail: 'robotics' }).contactEmail).toBe('Please enter a valid e-mail address.')
    expect(validateEvent({ ...event, contactEmail: 'robotics@metu' }).contactEmail).toBe('Please enter a valid e-mail address.')
    expect(validateEvent({ ...event, contactEmail: 'two words@metu.edu.tr' }).contactEmail).toBe(
      'Please enter a valid e-mail address.',
    )
    expect(validateEvent({ ...event, contactEmail: `${'a'.repeat(250)}@metu.edu.tr` }).contactEmail).toBe(
      'The contact e-mail can be at most 254 characters.',
    )
  })

  it('refuses a start in the past and an end before the start', () => {
    expect(validateEvent({ ...event, startDate: '2026-12-19' }).startDate).toBe('The start date cannot be in the past.')
    expect(validateEvent({ ...event, startDate: '2026-12-20', startTime: '11:00' }).startTime).toBe(
      'The start time has already passed.',
    )
    expect(validateEvent({ ...event, endDate: '2026-12-23' }).endDate).toBe(
      'The end date cannot be before the start date.',
    )
    expect(validateEvent({ ...event, endTime: '13:00' }).endTime).toBe('The event must end after it starts.')
  })

  it('limits the length of the texts', () => {
    expect(validateEvent({ ...event, title: 'x'.repeat(121) }).title).toBe('Title can be at most 120 characters.')
  })
})
