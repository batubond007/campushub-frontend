import { describe, expect, it } from 'vitest'
import { placesText, rejoinText } from '@/features/events/participation'
import { validateCapacity } from '@/features/events/validation'

// COD-17 (US-09): the "Maximum participants" field and the places left on a club event's page.

describe('Maximum participants (COD-17)', () => {
  it('accepts a whole number from 1 to 10000', () => {
    expect(validateCapacity('1')).toBeUndefined()
    expect(validateCapacity(' 30 ')).toBeUndefined()
    expect(validateCapacity('10000')).toBeUndefined()
  })

  it('refuses an empty, broken or out-of-range value', () => {
    expect(validateCapacity('')).toBe('Please enter the maximum number of participants.')
    expect(validateCapacity('2.5')).toBe('Please enter a whole number.')
    expect(validateCapacity('-2.5')).toBe('Please enter a whole number.')
    expect(validateCapacity('-')).toBe('Please enter a whole number.')
    expect(validateCapacity('0')).toBe('At least 1 participant must be able to join.')
    expect(validateCapacity('-1')).toBe('At least 1 participant must be able to join.')
    expect(validateCapacity('10001')).toBe('The maximum is 10,000 participants.')
  })

  it('is not lower than the students who have already joined when a club event is edited (COD-159)', () => {
    expect(validateCapacity('3', 3)).toBeUndefined()
    expect(validateCapacity('20', 3)).toBeUndefined()
    expect(validateCapacity('2', 3)).toBe(
      'The maximum number of participants cannot be lower than the number who have already joined (3).',
    )
    // The other checks still come first.
    expect(validateCapacity('', 3)).toBe('Please enter the maximum number of participants.')
  })
})

describe('Places left (COD-17)', () => {
  it('says nothing for events without a limit', () => {
    expect(placesText(null, null)).toBeNull()
  })

  it('counts the places that are left, and says when the event is full', () => {
    expect(placesText(3, 25)).toBe('3 of 25 places left')
    expect(placesText(1, 1)).toBe('1 of 1 place left')
    expect(placesText(0, 25)).toBe('Full · all 25 places are taken')
  })
})

describe('Joining again after cancelling (COD-149)', () => {
  const startTime = '2026-12-30T18:00:00Z'
  const closes = Date.parse('2026-12-30T06:00:00Z') // 12 hours before the start
  const closed = 'Joining is already closed, so you will not be able to join this event again.'

  it('says until when the student can join again', () => {
    expect(rejoinText({ joinable: true, startTime, capacity: null }, closes - 1)).toBe(
      'You can join again until 12 hours before the event starts.',
    )
  })

  it('adds that a place is needed when the event has a quota', () => {
    expect(rejoinText({ joinable: true, startTime, capacity: 25 }, closes - 1)).toBe(
      'You can join again until 12 hours before the event starts, if there is still a place.',
    )
  })

  it('does not promise joining again once joining has closed', () => {
    expect(rejoinText({ joinable: false, startTime, capacity: null }, closes + 1)).toBe(closed)
    expect(rejoinText({ joinable: false, startTime, capacity: 25 }, closes + 1)).toBe(closed)
  })

  it('notices that joining closed while the page was open', () => {
    expect(rejoinText({ joinable: true, startTime, capacity: null }, closes)).toBe(closed)
  })
})
