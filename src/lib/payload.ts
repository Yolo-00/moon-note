import { parseDraft, type Draft } from '../records/form'
import { parseItem } from '../records/registry'
import type { Item } from '../records/types'
import { isInt, isObject } from './validate'

/** 加密前的全部内容（草稿单独存，见 state/vault.ts） */
export interface Payload {
  items: Item[]
  /** 上次导出记录的时间，只和这台设备有关 */
  backupAt: number | null
}

/** 一条不认识就整份不要，免得悄悄丢记录 */
export function parseItems(raw: unknown): Item[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const items: Item[] = []
  const seen = new Set<string>()
  for (const value of raw) {
    const item = parseItem(value)
    if (!item || seen.has(item.id)) return undefined
    seen.add(item.id)
    items.push(item)
  }
  return items
}

export function parsePayload(raw: unknown): Payload | undefined {
  if (!isObject(raw)) return undefined
  const items = parseItems(raw.items)
  if (!items) return undefined
  const { backupAt } = raw
  return { items, backupAt: isInt(backupAt, 0, Number.MAX_SAFE_INTEGER) ? backupAt : null }
}

export const readDraft = (raw: unknown): Draft | null => parseDraft(raw) ?? null
