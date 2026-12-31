import { describe, expect, it } from 'vitest'
import { readSetting } from './define'
import {
  autoLockSetting,
  dismissedTipsSetting,
  hiddenKindsSetting,
  modeSetting,
  reportSetting,
  settings,
  themeSetting,
} from './registry'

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
    expect(readSetting(autoLockSetting, 2)).toBe(1)
  })

  it('经期不能隐藏，不认识的类型跳过', () => {
    expect(readSetting(hiddenKindsSetting, ['period', 'weight', 'photo'])).toEqual(['weight'])
  })

  it('医生汇总默认不含亲密等内容', () => {
    expect(reportSetting.defaultValue.parts).toEqual(['period', 'pain', 'symptom', 'temp'])
    expect(readSetting(reportSetting, { months: '9', parts: [] })).toEqual(
      reportSetting.defaultValue,
    )
  })

  it('提示的时间只收数字', () => {
    expect(readSetting(dismissedTipsSetting, { varied: 5, long: 'x', other: 1 })).toEqual({
      varied: 5,
    })
  })
})
