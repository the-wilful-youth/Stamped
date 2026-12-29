import { describe, expect, it, vi } from 'vitest'

vi.mock('./supabase', () => ({ supabase: {} })) // needs env vars CI doesn't have; unused here
const { safePath } = await import('./errorReport')

describe('safePath', () => {
  it('removes share tokens and handles, keeps ordinary paths', () => {
    expect(safePath('/atlas/Zk3s9fQx_8aLk2mN0pQr7w')).toBe('/atlas/[redacted]')
    expect(safePath('/share/abcDEF123456789xyz/extra')).toBe('/share/[redacted]/extra')
    expect(safePath('/u/anurag')).toBe('/u/[redacted]')
    expect(safePath('/hot-lists/12-jyotirlingas')).toBe('/hot-lists/12-jyotirlingas')
    expect(safePath('/')).toBe('/')
    expect(safePath('/x'.repeat(200))).toHaveLength(200)
  })
})
