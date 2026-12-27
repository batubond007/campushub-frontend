import { describe, expect, it } from 'vitest'
import { canJoinClubs, memberCountText } from '@/features/clubs/membership'

// COD-18 (US-10): who sees "Join club" and how the member count reads on the club page.

describe('Club membership (COD-18)', () => {
  it('lets Students and Club Managers join clubs, but not admins', () => {
    expect(canJoinClubs('STUDENT')).toBe(true)
    expect(canJoinClubs('CLUB_MANAGER')).toBe(true)
    expect(canJoinClubs('DEVELOPER_ADMIN')).toBe(true)
    expect(canJoinClubs('UNIVERSITY_ADMIN')).toBe(false)
    expect(canJoinClubs('SYSTEM_ADMIN')).toBe(false)
    expect(canJoinClubs(undefined)).toBe(false)
  })

  it('counts members in plain words', () => {
    expect(memberCountText(0)).toBe('No members yet.')
    expect(memberCountText(1)).toBe('1 member')
    expect(memberCountText(12)).toBe('12 members')
  })
})
