import { expect, test } from 'vitest'
import { toCsv } from './csv'

test('RFC 4180 escaping', () => {
  expect(toCsv([])).toBe('')
  expect(toCsv([
    { name: 'Kedarnath, Uttarakhand', note: 'said "Har Har"', body: 'line1\nline2', n: 3, x: null, tags: ['a'] },
    { name: 'Plain', note: '', body: 'cr\r', n: 0, x: false, tags: null },
  ])).toBe(
    'name,note,body,n,x,tags\r\n' +
    '"Kedarnath, Uttarakhand","said ""Har Har""","line1\nline2",3,,"[""a""]"\r\n' +
    'Plain,,"cr\r",0,false,\r\n',
  )
})
