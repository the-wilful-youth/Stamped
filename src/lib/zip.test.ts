import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { crc32, zip } from './zip'

const enc = new TextEncoder()

test('crc32 of a known string', () => {
  expect(crc32(enc.encode('hello world'))).toBe(0x0d4a1185)
  expect(crc32(new Uint8Array())).toBe(0)
})

test('zip structure parses back: signatures, entries, CRCs, data', async () => {
  const files = { 'data.json': '{"a":1}', 'photos/केदारनाथ.jpg': new Uint8Array([0, 255, 7]), 'empty.csv': '' }
  const buf = new Uint8Array(await zip(Object.entries(files).map(([name, data]) => ({ name, data }))).arrayBuffer())
  const v = new DataView(buf.buffer)
  const endAt = buf.length - 22
  expect(v.getUint32(endAt, true)).toBe(0x06054b50)
  const count = v.getUint16(endAt + 10, true)
  expect(count).toBe(3)
  let at = v.getUint32(endAt + 16, true)
  const dec = new TextDecoder()
  for (const [name, data] of Object.entries(files)) {
    const bytes = typeof data === 'string' ? enc.encode(data) : data
    expect(v.getUint32(at, true)).toBe(0x02014b50)
    expect(v.getUint16(at + 8, true) & 0x0800).toBe(0x0800)
    const nameLen = v.getUint16(at + 28, true)
    expect(dec.decode(buf.subarray(at + 46, at + 46 + nameLen))).toBe(name)
    expect(v.getUint32(at + 16, true)).toBe(crc32(bytes))
    const local = v.getUint32(at + 42, true)
    expect(v.getUint32(local, true)).toBe(0x04034b50)
    const start = local + 30 + v.getUint16(local + 26, true)
    expect([...buf.subarray(start, start + bytes.length)]).toEqual([...bytes])
    at += 46 + nameLen
  }
})

test.skipIf(!existsSync('/usr/bin/unzip'))('unzip accepts it and the CRCs check out', async () => {
  const path = join(mkdtempSync(join(tmpdir(), 'zip-')), 'out.zip')
  writeFileSync(path, new Uint8Array(await zip([{ name: 'a.txt', data: 'hello world' }, { name: 'dir/b.bin', data: new Uint8Array(1000).fill(9) }]).arrayBuffer()))
  const out = execFileSync('/usr/bin/unzip', ['-t', path]).toString()
  expect(out).toContain('No errors detected')
  expect(execFileSync('/usr/bin/unzip', ['-l', path]).toString()).toMatch(/2 files/)
})
