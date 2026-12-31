import { parseDraft, type Draft } from '../records/form'
import type { Item } from '../records/types'
import { settings } from '../settings/registry'
import { settingId } from '../settings/define'
import {
  openKey,
  parseBox,
  parseSealed,
  seal,
  unseal,
  WrongPassword,
  type KeyBox,
  type Sealed,
} from './crypto'
import { parseItems } from './payload'
import { isInt, isObject } from './validate'

export const BACKUP_FORMAT = 1
export const MAX_FILE_BYTES = 50 * 1024 * 1024
const DAY = 86_400_000

export const PARTS = ['records', 'settings', 'draft'] as const
export type Part = (typeof PARTS)[number]

export type BackupProblem = 'not-backup' | 'damaged' | 'newer' | 'password' | 'too-big'

export const PROBLEM_TEXT: Record<BackupProblem, string> = {
  'not-backup': '这不是月笺的备份文件，请重新选择。',
  damaged: '备份文件已损坏，没有导入。换一份备份试试。',
  newer: '备份来自更新的版本，请先更新月笺。',
  password: '密码不对，本机数据没有变化。试试导出那时用的密码。',
  'too-big': '文件太大，不是月笺的备份文件，请重新选择。',
}

export class BackupError extends Error {
  constructor(readonly problem: BackupProblem) {
    super(problem)
  }
}

/** 还没输密码时能知道的内容 */
export interface BackupFile {
  contains: Part[]
  box: KeyBox
  sealed: Sealed
}

export interface BackupContent {
  contains: Part[]
  records: Item[]
  settings: Item[]
  draft: Draft | null
  /** 主题等设置这个版本没有，跳过了 */
  skippedSettings: boolean
  /** 有晚于现在 1 天以上的修改时间 */
  fromFuture: boolean
}

const parseParts = (raw: unknown): Part[] | undefined => {
  if (!Array.isArray(raw) || raw.length === 0) return undefined
  const parts = PARTS.filter((part) => raw.includes(part))
  return parts.length === raw.length ? parts : undefined
}

export const isSetting = (item: Item) => item.kind === 'setting'

/** 生成备份文件的文字。锁好的密钥原样复制，所以不需要密码 */
export async function buildBackup(
  key: CryptoKey,
  box: KeyBox,
  source: { items: Iterable<Item>; draft: Draft | null },
  wanted: readonly Part[],
  now: Date,
): Promise<string> {
  const contains = PARTS.filter(
    (part) => wanted.includes(part) && (part !== 'draft' || source.draft !== null),
  )
  const items = [...source.items].filter((item) =>
    contains.includes(isSetting(item) ? 'settings' : 'records'),
  )
  const content = {
    contains,
    items,
    ...(contains.includes('draft') ? { draft: source.draft } : {}),
  }
  return JSON.stringify({
    app: 'moon-note',
    format: BACKUP_FORMAT,
    exportedAt: now.toISOString(),
    contains,
    box,
    sealed: await seal(key, content),
  })
}

export function parseBackupFile(text: string): BackupFile {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new BackupError('not-backup')
  }
  if (!isObject(raw) || raw.app !== 'moon-note') throw new BackupError('not-backup')
  if (!isInt(raw.format, 1, Number.MAX_SAFE_INTEGER)) throw new BackupError('damaged')
  if (raw.format > BACKUP_FORMAT) throw new BackupError('newer')
  const contains = parseParts(raw.contains)
  const box = parseBox(raw.box)
  const sealed = parseSealed(raw.sealed)
  if (!contains || !box || !sealed) throw new BackupError('damaged')
  return { contains, box, sealed }
}

/** 设置单独挑一遍：不认识的跳过，不影响其他内容 */
function pickSettings(items: Item[]) {
  const known = new Map(settings.map((s) => [settingId(s), s]))
  const kept = items.filter((item) => {
    const setting = known.get(item.id)
    if (!setting) return false
    return !('value' in item) || setting.parse(item.value) !== undefined
  })
  return { kept, skipped: kept.length < items.length }
}

export async function openBackup(
  file: BackupFile,
  password: string,
  now: number,
): Promise<BackupContent> {
  let raw: unknown
  try {
    raw = await unseal(await openKey(password, file.box), file.sealed)
  } catch (error) {
    throw new BackupError(error instanceof WrongPassword ? 'password' : 'damaged')
  }
  const contains = isObject(raw) ? parseParts(raw.contains) : undefined
  const items = isObject(raw) ? parseItems(raw.items) : undefined
  // 外面写的和里面的对不上，说明文件被改过
  if (!isObject(raw) || !items || contains?.join() !== file.contains.join()) {
    throw new BackupError('damaged')
  }
  const draft = contains.includes('draft') ? parseDraft(raw.draft) : null
  if (draft === undefined) throw new BackupError('damaged')
  const records = items.filter((item) => !isSetting(item))
  if (records.length > 0 && !contains.includes('records')) throw new BackupError('damaged')
  const { kept, skipped } = pickSettings(items.filter(isSetting))
  return {
    contains,
    records,
    settings: contains.includes('settings') ? kept : [],
    draft,
    skippedSettings: skipped,
    fromFuture: items.some((item) => item.updatedAt > now + DAY),
  }
}

export const backupName = (day: string) => `moon-note-backup-${day}.json`
