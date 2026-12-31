import { describe, expect, it } from 'vitest'
import { canCreateListings, LISTING_LIMITS, validateListing } from '@/features/listings/validation'

// COD-23 (US-15): the rules of the Create listing form, and who sees "Create listing".

describe('Create listing form (COD-23)', () => {
  it('accepts a type, a title and a description', () => {
    expect(validateListing({ type: 'SECOND_HAND', title: 'Calculus textbook', description: 'Good condition.' })).toEqual({})
    expect(validateListing({ type: 'LOST', title: 'Blue umbrella', description: 'Left in B-204.' })).toEqual({})
    expect(validateListing({ type: 'FOUND', title: 'Student card', description: 'At the cafeteria.' })).toEqual({})
  })

  it('needs a type, a title and a description, also when they are only spaces (AC-01)', () => {
    expect(validateListing({ type: '', title: '   ', description: '\n\n' })).toEqual({
      type: 'Please choose a type.',
      title: 'Please enter a title.',
      description: 'Please enter a description.',
    })
  })

  it('counts the trimmed text against the same limits as the backend', () => {
    const title = 't'.repeat(LISTING_LIMITS.title)
    const description = 'd'.repeat(LISTING_LIMITS.description)
    expect(validateListing({ type: 'FOUND', title: ` ${title} `, description: ` ${description} ` })).toEqual({})
    expect(validateListing({ type: 'FOUND', title: `${title}t`, description: `${description}d` })).toEqual({
      title: 'Title can be at most 100 characters.',
      description: 'Description can be at most 1000 characters.',
    })
  })
})

describe('Who creates listings (COD-23)', () => {
  it('lets Students and Club Managers create listings, but not admins', () => {
    expect(canCreateListings('STUDENT')).toBe(true)
    expect(canCreateListings('CLUB_MANAGER')).toBe(true)
    expect(canCreateListings('DEVELOPER_ADMIN')).toBe(true)
    expect(canCreateListings('UNIVERSITY_ADMIN')).toBe(false)
    expect(canCreateListings('SYSTEM_ADMIN')).toBe(false)
    expect(canCreateListings(undefined)).toBe(false)
  })
})
