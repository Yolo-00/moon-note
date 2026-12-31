import { isLive, type Items } from '../records/types'
import { isUserRecord } from './merge'

const DAY = 86_400_000
const REMIND_AFTER = 7

/** 该提醒备份时返回已经几天没备份，不用提醒时返回 null */
export function backupOverdue(items: Items, backupAt: number | null, now: number): number | null {
  let changedAt = -Infinity
  let firstAt = Infinity
  for (const item of items.values()) {
    if (!isUserRecord(item)) continue
    changedAt = Math.max(changedAt, item.updatedAt)
    if (isLive(item)) firstAt = Math.min(firstAt, item.createdAt)
  }
  // 从没备份过，就从记下第一条那天算起
  const since = backupAt ?? firstAt
  if (changedAt <= (backupAt ?? -Infinity)) return null
  const days = Math.floor((now - since) / DAY)
  return days > REMIND_AFTER ? days : null
}

export const daysSince = (stamp: number, now: number) =>
  Math.max(0, Math.floor((now - stamp) / DAY))
