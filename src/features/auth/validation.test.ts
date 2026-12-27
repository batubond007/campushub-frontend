import { describe, expect, it } from 'vitest'
import { isStudentNumberEmail, isUniversityEmail, validateLogin, validateSignup } from '@/features/auth/validation'

// COD-142 (review finding 4): the sign-up (US-01, COD-137) and log-in (US-03) rules the forms check before sending.

const signup = {
  fullName: 'Ayşe Yılmaz',
  email: 'ayse.yilmaz@metu.edu.tr',
  password: 'Demo1234',
  confirmPassword: 'Demo1234',
}

describe('sign-up form (US-01)', () => {
  it('accepts a name.surname METU address with a strong password', () => {
    expect(validateSignup(signup)).toEqual({})
  })

  it('accepts only the university domain itself (AC-01)', () => {
    expect(isUniversityEmail('Ayse.Yilmaz@METU.edu.tr')).toBe(true)
    expect(isUniversityEmail('ayse.yilmaz@ceng.metu.edu.tr')).toBe(false)
    expect(validateSignup({ ...signup, email: 'ayse.yilmaz@gmail.com' }).email).toBe(
      'Please use your university e-mail (@metu.edu.tr).',
    )
  })

  it('refuses the student-number address of the same mailbox (COD-137)', () => {
    expect(isStudentNumberEmail('E123456@METU.edu.tr')).toBe(true)
    expect(isStudentNumberEmail('e12345@metu.edu.tr')).toBe(false)
    expect(isStudentNumberEmail('ayse.yilmaz2@metu.edu.tr')).toBe(false)
    expect(validateSignup({ ...signup, email: 'e123456@metu.edu.tr' }).email).toBe(
      'Please sign up with your name.surname@metu.edu.tr address instead of your student-number address.',
    )
  })

  it('shows a message for every missing or invalid field (AC-03)', () => {
    expect(validateSignup({ fullName: ' ', email: 'not-an-email', password: 'short', confirmPassword: 'other' })).toEqual({
      fullName: 'Please enter your full name.',
      email: 'Please enter a valid e-mail address.',
      password: 'Password must be at least 8 characters with a letter and a number.',
      confirmPassword: 'Passwords do not match.',
    })
  })
})

describe('log-in form (US-03)', () => {
  it('asks for the e-mail address and the password', () => {
    expect(validateLogin('', '')).toEqual({
      email: 'Please enter your e-mail address.',
      password: 'Please enter your password.',
    })
    expect(validateLogin('ayse.yilmaz@metu.edu.tr', 'Demo1234')).toEqual({})
  })
})
