import { describe, expect, it } from 'vitest'
import { placesText } from '@/features/events/participation'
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
