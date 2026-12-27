import { describe, expect, it } from 'vitest'
import { ANNOUNCEMENT_LIMITS, validateAnnouncement } from '@/features/clubs/validation'

// COD-16 (US-08): the rules of the announcement form a Club Manager sees before posting or saving.

describe('Announcement form (COD-16)', () => {
  it('accepts a title and a text', () => {
    expect(validateAnnouncement({ title: 'Meeting on Friday', body: 'Room B-204 at 18:00.' })).toEqual({})
  })

  it('needs a title and a text, also when they are only spaces', () => {
    expect(validateAnnouncement({ title: '   ', body: '\n\n' })).toEqual({
      title: 'Please enter a title.',
      body: 'Please write the announcement.',
    })
  })

  it('counts the trimmed text against the same limits as the backend', () => {
    const title = 't'.repeat(ANNOUNCEMENT_LIMITS.title)
    const body = 'b'.repeat(ANNOUNCEMENT_LIMITS.body)
    expect(validateAnnouncement({ title: ` ${title} `, body: ` ${body} ` })).toEqual({})
    expect(validateAnnouncement({ title: `${title}t`, body: `${body}b` })).toEqual({
      title: 'Title can be at most 120 characters.',
      body: 'Text can be at most 2000 characters.',
    })
  })
})
