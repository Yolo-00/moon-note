import type { CalendarDate } from '@internationalized/date'
import { useEffect, useEffectEvent, useMemo, useSyncExternalStore } from 'react'
import { currentDate } from '../lib/dates'
import { buildDiary, type Diary } from '../lib/diary'
import type { Item, Items } from '../records/types'
import { readSetting, settingId, type Setting } from '../settings/define'
import { pushLayer } from './back'
import { commit, getVault, useVault } from './vault'

let day = currentDate()

/** 过了零点或从后台回来时，“今天”要跟着变 */
function subscribeDay(listener: () => void) {
  const check = () => {
    const next = currentDate()
    if (next.compare(day) === 0) return
    day = next
    listener()
  }
  const timer = setInterval(check, 30_000)
  document.addEventListener('visibilitychange', check)
  check()
  return () => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', check)
  }
}

export const useToday = (): CalendarDate => useSyncExternalStore(subscribeDay, () => day)

/** 锁定后没有人再用这份 items，算好的结果也会跟着被回收 */
const cache = new WeakMap<Items, Diary>()

function diaryOf(items: Items, today: CalendarDate): Diary {
  const saved = cache.get(items)
  if (saved?.today.compare(today) === 0) return saved
  const diary = buildDiary(items, today)
  cache.set(items, diary)
  return diary
}

/** 各页面共用一份算好的结果 */
export const useDiary = (): Diary => diaryOf(useVault().items, useToday())

const rawSetting = (items: Items, id: string) => {
  const item = items.get(id)
  return item && 'value' in item ? item.value : undefined
}

export const settingChange = <T>(setting: Setting<T>, value: T, items: Items): Item => {
  const id = settingId(setting)
  const old = items.get(id)
  const now = Date.now()
  return {
    id,
    kind: 'setting',
    createdAt: old?.createdAt ?? now,
    updatedAt: old ? Math.max(now, old.updatedAt + 1) : now,
    value,
  }
}

export const saveSetting = <T>(setting: Setting<T>, value: T) =>
  commit((items) => [settingChange(setting, value, items)])

export const getSetting = <T>(setting: Setting<T>): T =>
  readSetting(setting, rawSetting(getVault().items, settingId(setting)))

export function useSetting<T>(setting: Setting<T>): T {
  const { items } = useVault()
  const raw = rawSetting(items, settingId(setting))
  return useMemo(() => readSetting(setting, raw), [setting, raw])
}

/** 打开着的时候，返回键先交给它处理 */
export function useBackLayer(onBack: () => boolean) {
  const handle = useEffectEvent(onBack)
  useEffect(() => pushLayer(() => handle()), [])
}
