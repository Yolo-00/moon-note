import { describe, expect, it } from 'vitest'
import type { Item } from '../records/types'
import { planImport } from './import-plan'

const note = (id: string, text: string, updatedAt = 1): Item => ({
  id,
  kind: 'note',
  createdAt: 1,
  updatedAt,
  at: '2026-12-01T08:00',
  text,
})
const theme = (value: string, updatedAt: number): Item => ({
  id: 'setting:theme',
  kind: 'setting',
  createdAt: 1,
  updatedAt,
  value,
})
const local = new Map([note('a', '本机'), theme('morning-mist', 1)].map((i) => [i.id, i]))
const content = {
  contains: ['records', 'settings'] as ('records' | 'settings')[],
  records: [note('b', '备份')],
  settings: [theme('moon-white', 5)],
}

describe('导入计划', () => {
  it('合并时两边的记录都留，并说明哪些设置会变', () => {
    const plan = planImport(local, content, { mode: 'merge', records: true, settings: true }, 9)
    expect([...plan.items.keys()].sort()).toEqual(['a', 'b', 'setting:theme'])
    expect(plan).toMatchObject({ added: 1, updated: 0, deleted: 0 })
    expect(plan.settingChanges).toEqual([{ id: 'theme', label: '主题', from: '晨雾', to: '月白' }])
  })

  it('覆盖时只留备份里的记录', () => {
    const plan = planImport(local, content, { mode: 'cover', records: true, settings: false }, 9)
    expect(plan.items.has('a')).toBe(false)
    expect(plan).toMatchObject({ added: 1, deleted: 1 })
    expect(plan.settingChanges).toEqual([])
  })

  it('只导入设置时，记录一条不变；反过来也一样', () => {
    for (const mode of ['merge', 'cover'] as const) {
      const only = planImport(local, content, { mode, records: false, settings: true }, 9)
      expect(only.items.get('a')).toBe(local.get('a'))
      expect(only.items.has('b')).toBe(false)
      const rest = planImport(local, content, { mode, records: true, settings: false }, 9)
      expect(rest.items.get('setting:theme')).toBe(local.get('setting:theme'))
    }
  })

  it('只含设置的备份，覆盖也不会动记录', () => {
    const settingsOnly = { ...content, contains: ['settings' as const], records: [] }
    const plan = planImport(
      local,
      settingsOnly,
      { mode: 'cover', records: true, settings: true },
      9,
    )
    expect(plan.items.get('a')).toBe(local.get('a'))
  })
})
