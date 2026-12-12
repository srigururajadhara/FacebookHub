import { validateEmail, validateName, validatePassword } from '../components/auth/validation'

describe('validateEmail', () => {
  it('requires a value', () => {
    expect(validateEmail('')).toBe('Email is required')
    expect(validateEmail('   ')).toBe('Email is required')
  })
  it('rejects malformed addresses', () => {
    for (const bad of ['plain', 'a@b', '@x.com', 'a b@x.com', 'a@@x.com']) {
      expect(validateEmail(bad)).toBe('Enter a valid email address')
    }
  })
  it('accepts valid addresses (trimmed)', () => {
    expect(validateEmail('me@example.com')).toBeNull()
    expect(validateEmail('  me@example.com ')).toBeNull()
  })
})

describe('validatePassword', () => {
  it('requires a value', () => {
    expect(validatePassword('')).toBe('Password is required')
  })
  it('enforces min length when given', () => {
    expect(validatePassword('short', 8)).toBe('Password must be at least 8 characters')
    expect(validatePassword('longenough', 8)).toBeNull()
  })
  it('defaults to min length 1', () => {
    expect(validatePassword('x')).toBeNull()
  })
})

describe('validateName', () => {
  it('requires a non-blank name', () => {
    expect(validateName('  ')).toBe('Name is required')
  })
  it('limits to 100 characters', () => {
    expect(validateName('a'.repeat(101))).toBe('Name must be 100 characters or fewer')
    expect(validateName('a'.repeat(100))).toBeNull()
    expect(validateName('Ada')).toBeNull()
  })
})
