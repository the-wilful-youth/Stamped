import { describe, expect, it } from 'vitest'
import { parseMapStyle, stepStyle } from './mapStyle'

describe('parseMapStyle', () => {
  it('keeps known styles and falls back to dark', () => {
    expect(parseMapStyle('light')).toBe('light')
    expect(parseMapStyle('satellite')).toBe('satellite')
    expect(parseMapStyle(null)).toBe('dark')
    expect(parseMapStyle('neon')).toBe('dark')
  })
})

describe('stepStyle', () => {
  it('moves with arrows and wraps both ways', () => {
    expect(stepStyle('dark', 'ArrowRight')).toBe('satellite')
    expect(stepStyle('light', 'ArrowDown')).toBe('dark')
    expect(stepStyle('dark', 'ArrowLeft')).toBe('light')
    expect(stepStyle('satellite', 'ArrowUp')).toBe('dark')
  })
  it('ignores other keys', () => {
    expect(stepStyle('dark', 'Enter')).toBeNull()
  })
})
