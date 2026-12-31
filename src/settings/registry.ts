import { isInt, isObject } from '../lib/validate'
import { ENTRY_IDS } from '../records/form'
import { entries } from '../records/registry'
import type { EntryId } from '../records/types'
import { defaultTheme, themes } from '../themes/config'
import type { Mode } from '../themes/types'
import { defineSetting, type Setting } from './define'

const oneOf =
  <T>(list: readonly T[]) =>
  (raw: unknown) =>
    list.find((v) => v === raw)

const listOf =
  <T>(list: readonly T[]) =>
  (raw: unknown): T[] | undefined =>
    // 不认识的项跳过，其余照用
    Array.isArray(raw) ? list.filter((v) => raw.includes(v)) : undefined

const MODES: readonly Mode[] = ['light', 'dark', 'system']
const MODE_TEXT: Record<Mode, string> = { light: '浅色', dark: '深色', system: '跟随系统' }

export const themeSetting = defineSetting<string>({
  id: 'theme',
  label: '主题',
  defaultValue: defaultTheme.id,
  parse: (raw) => themes.find((t) => t.id === raw)?.id,
  text: (id) => themes.find((t) => t.id === id)?.name ?? '',
})

export const modeSetting = defineSetting<Mode>({
  id: 'mode',
  label: '深浅色',
  defaultValue: 'system',
  parse: oneOf(MODES),
  text: (mode) => MODE_TEXT[mode],
})

export const LOCK_MINUTES = [1, 5, 15] as const
export const autoLockSetting = defineSetting<number>({
  id: 'autoLock',
  label: '自动锁定',
  defaultValue: 1,
  parse: oneOf<number>(LOCK_MINUTES),
  text: (minutes) => `${minutes} 分钟`,
})

const HIDEABLE = ENTRY_IDS.filter((id) => id !== 'period')
export const hiddenKindsSetting = defineSetting<EntryId[]>({
  id: 'hiddenKinds',
  label: '不显示的类型',
  defaultValue: [],
  parse: listOf(HIDEABLE),
  text: (ids) => ids.map((id) => entries[id].name).join('、') || '无',
})

export type Range = '3' | '6' | '12' | 'all'
export const RANGES: readonly { id: Range; label: string }[] = [
  { id: '3', label: '近3个月' },
  { id: '6', label: '近6个月' },
  { id: '12', label: '近1年' },
  { id: 'all', label: '全部' },
]
export const statsRangeSetting = defineSetting<Range>({
  id: 'statsRange',
  label: '统计范围',
  defaultValue: '6',
  parse: (raw) => RANGES.find((r) => r.id === raw)?.id,
  text: (id) => RANGES.find((r) => r.id === id)?.label ?? '',
})

export const REPORT_PARTS = [
  { id: 'period', label: '经期' },
  { id: 'pain', label: '痛经' },
  { id: 'symptom', label: '症状' },
  { id: 'temp', label: '体温' },
  { id: 'weight', label: '体重' },
  { id: 'sex', label: '亲密' },
  { id: 'mood', label: '心情' },
  { id: 'note', label: '随手记' },
] as const
export type ReportPart = (typeof REPORT_PARTS)[number]['id']
export interface ReportChoice {
  months: '3' | '6' | '12'
  parts: ReportPart[]
}
const PART_IDS = REPORT_PARTS.map((p) => p.id)
export const reportSetting = defineSetting<ReportChoice>({
  id: 'report',
  label: '医生汇总的选择',
  defaultValue: { months: '6', parts: ['period', 'pain', 'symptom', 'temp'] },
  parse: (raw) => {
    if (!isObject(raw)) return undefined
    const months = (['3', '6', '12'] as const).find((m) => m === raw.months)
    const parts = listOf(PART_IDS)(raw.parts)
    return months && parts ? { months, parts } : undefined
  },
})

export const TIP_IDS = ['varied', 'length', 'long'] as const
export type TipId = (typeof TIP_IDS)[number]
/** 每种提示最近一次点“知道了”的时间 */
export const dismissedTipsSetting = defineSetting<Partial<Record<TipId, number>>>({
  id: 'dismissedTips',
  label: '已看过的提示',
  defaultValue: {},
  parse: (raw) =>
    isObject(raw)
      ? Object.fromEntries(
          TIP_IDS.flatMap((id) =>
            isInt(raw[id], 0, Number.MAX_SAFE_INTEGER) ? [[id, raw[id]]] : [],
          ),
        )
      : undefined,
})

/** 全部设置项；加一项就在这里登记，导出、导入、合并会自动带上 */
export const settings = [
  themeSetting,
  modeSetting,
  autoLockSetting,
  hiddenKindsSetting,
  statsRangeSetting,
  reportSetting,
  dismissedTipsSetting,
] as unknown as readonly Setting<unknown>[] // 值的类型各不相同，放进一个列表只用公共部分
