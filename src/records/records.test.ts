import { describe, expect, it } from 'vitest'
import note from './note'
import { recordKinds } from './registry'

describe('记录类型登记', () => {
  it('编号不重复', () => {
    const kinds = recordKinds.map((k) => k.kind)
    expect(new Set(kinds).size).toBe(kinds.length)
  })
})

describe('随手记的校验', () => {
  const good = { at: '2026-12-10T22:30', text: '<img onerror=alert(1)>' }

  it('原样保留文字，只取认识的字段', () => {
    expect(note.parse({ ...good, extra: 1, __proto__: { x: 1 } })).toEqual(good)
  })

  it.each([
    null,
    [],
    'x',
    {},
    { ...good, at: '2026-02-30T10:00' },
    { ...good, at: '2026-12-10' },
    { ...good, at: '2026-12-10T25:00' },
    { ...good, at: 5 },
    { ...good, text: 5 },
    { ...good, text: 'x'.repeat(10_001) },
  ])('拒绝不合格的内容 %#', (raw) => {
    expect(note.parse(raw)).toBeUndefined()
  })

  it('刚好 10000 字可以', () => {
    expect(note.parse({ ...good, text: 'x'.repeat(10_000) })).toBeDefined()
  })
})
