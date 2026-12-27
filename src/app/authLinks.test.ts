import { expect, test } from 'vitest'
import { readConfirmLink, readUrlAuthError } from './authLinks'

const u = (s: string) => new URL(s, 'http://localhost:5173')

test('reads a well-formed confirm link', () => {
  expect(readConfirmLink(u('/auth/confirm?token_hash=pkce_abc123def456&type=recovery'))).toEqual({ tokenHash: 'pkce_abc123def456', type: 'recovery' })
  expect(readConfirmLink(u('/auth/confirm?token_hash=0123456789abcdef&type=email'))).toEqual({ tokenHash: '0123456789abcdef', type: 'email' })
})

test('rejects malformed confirm links and ignores other pages', () => {
  expect(readConfirmLink(u('/auth/confirm?token_hash=abc&type=email'))).toBe('invalid') // too short
  expect(readConfirmLink(u('/auth/confirm?token_hash=0123456789abcdef&type=admin'))).toBe('invalid')
  expect(readConfirmLink(u('/auth/confirm?token_hash=<script>alert(1)</script>&type=email'))).toBe('invalid')
  expect(readConfirmLink(u('/auth/confirm'))).toBe('invalid')
  expect(readConfirmLink(u('/?token_hash=0123456789abcdef&type=email'))).toBeNull()
})

test('turns Supabase redirect errors into readable text', () => {
  expect(readUrlAuthError(u('/#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired'))).toMatch(/expired or was already used/)
  expect(readUrlAuthError(u('/?error=server_error&error_description=Something+broke'))).toBe('Something broke')
  expect(readUrlAuthError(u('/'))).toBeNull()
})
