import type { Item, Items } from '../records/types'
import { readSetting, settingId } from '../settings/define'
import { settings } from '../settings/registry'
import { isSetting, type BackupContent } from './backup'
import { countChanges, mergeItems, type Counts, type Overlap } from './merge'

export interface ImportChoice {
  /** merge 两边都留；cover 用备份换掉本机的 */
  mode: 'merge' | 'cover'
  records: boolean
  settings: boolean
}

export interface SettingChange {
  id: string
  label: string
  /** 说不清楚的设置只写“有变化” */
  from: string | null
  to: string | null
}

export interface ImportPlan extends Counts {
  items: Items
  overlaps: Overlap[]
  settingChanges: SettingChange[]
}

const valueOf = (items: Items, id: string) => {
  const item = items.get(id)
  return item && 'value' in item ? item.value : undefined
}

function settingChanges(before: Items, after: Items): SettingChange[] {
  return settings.flatMap((setting) => {
    const from = readSetting(setting, valueOf(before, settingId(setting)))
    const to = readSetting(setting, valueOf(after, settingId(setting)))
    if (JSON.stringify(from) === JSON.stringify(to)) return []
    const { id, label, text } = setting
    return [{ id, label, from: text ? text(from) : null, to: text ? text(to) : null }]
  })
}

/** 算出导入后的样子。只是计算，不改动传入的数据 */
export function planImport(
  local: Items,
  content: Pick<BackupContent, 'records' | 'settings' | 'contains'>,
  choice: ImportChoice,
  now: number,
): ImportPlan {
  const records = choice.records && content.contains.includes('records')
  const withSettings = choice.settings && content.contains.includes('settings')
  const incoming: Item[] = [
    ...(records ? content.records : []),
    ...(withSettings ? content.settings : []),
  ]
  // 覆盖时，先去掉本机里要被换掉的那部分
  const base =
    choice.mode === 'merge'
      ? local
      : new Map([...local].filter(([, item]) => (isSetting(item) ? !withSettings : !records)))
  const { items, overlaps } = mergeItems(base, incoming, now)
  return {
    items,
    overlaps,
    ...countChanges(local, items),
    settingChanges: settingChanges(local, items),
  }
}
