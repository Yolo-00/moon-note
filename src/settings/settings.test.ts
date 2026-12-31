import { describe, expect, it } from 'vitest'
import { readSetting } from './define'
import { modeSetting, settings, themeSetting } from './registry'

describe('设置项登记', () => {
  it('编号不重复，默认值能通过自己的校验', () => {
    const ids = settings.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const s of settings) expect(s.parse(s.defaultValue)).toEqual(s.defaultValue)
  })

  it('认不出的内容用默认值', () => {
    expect(readSetting(themeSetting, 'gone')).toBe(themeSetting.defaultValue)
    expect(readSetting(modeSetting, 'dark')).toBe('dark')
    expect(readSetting(modeSetting, 7)).toBe('system')
  })
})
