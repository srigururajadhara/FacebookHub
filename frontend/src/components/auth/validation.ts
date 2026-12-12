const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateEmail(email: string): string | null {
  if (!email.trim()) return 'Email is required'
  if (!EMAIL_RE.test(email.trim())) return 'Enter a valid email address'
  return null
}

export function validatePassword(password: string, minLength = 1): string | null {
  if (!password) return 'Password is required'
  if (password.length < minLength) return `Password must be at least ${minLength} characters`
  return null
}

export function validateName(name: string): string | null {
  if (!name.trim()) return 'Name is required'
  if (name.trim().length > 100) return 'Name must be 100 characters or fewer'
  return null
}
