import { expect, test, vi } from 'vitest'

vi.mock('../../lib/supabase', () => ({ supabase: { auth: { onAuthStateChange() {} } } }))
const { extOf, sha256Hex } = await import('./upload')

test('sha256Hex matches the known digest of "abc"', async () => {
  expect(await sha256Hex(new TextEncoder().encode('abc').buffer as ArrayBuffer)).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
})

test('extOf uses the name, then the mime type, and fits the column check', () => {
  expect(extOf(new File([], 'IMG_1.HEIC'))).toBe('heic')
  expect(extOf(new File([], 'scan', { type: 'image/png' }))).toBe('png')
  expect(extOf(new File([], 'weird.toolongext', { type: '' }))).toBe('bin')
})
