import { useSyncExternalStore } from 'react'
import {
  createKey,
  openKey,
  parseBox,
  parseSealed,
  seal,
  unseal,
  WrongPassword,
  type KeyBox,
} from '../lib/crypto'
import { buildBackup, type Part } from '../lib/backup'
import { parsePayload, readDraft, type Payload } from '../lib/payload'
import type { Draft, EntryForm } from '../records/form'
import type { Item, Items } from '../records/types'
import {
  eraseAll,
  readDraftBox,
  readInstallSeen,
  readVault,
  writeDraftBox,
  writeInstallSeen,
  writeVault,
  type StoredVault,
} from './storage'

/**
 * 解锁后的全部内容。数据密钥只放在这个文件里，不往外传；
 * 锁定时和记录一起清掉。
 */
export interface VaultState {
  phase: 'loading' | 'new' | 'locked' | 'open' | 'unavailable' | 'damaged'
  items: Items
  backupAt: number | null
  draft: Draft | null
  installSeen: boolean
}

interface Session {
  key: CryptoKey
  box: KeyBox
  revision: number
}

export class VaultLocked extends Error {}

const LOCK_NAME = 'moon-note-write'
const NO_ITEMS: Items = new Map()

let state: VaultState = {
  phase: 'loading',
  items: NO_ITEMS,
  backupAt: null,
  draft: null,
  installSeen: false,
}
let session: Session | null = null
const listeners = new Set<() => void>()
const channel = new BroadcastChannel('moon-note')

const set = (patch: Partial<VaultState>) => {
  state = { ...state, ...patch }
  listeners.forEach((listener) => {
    listener()
  })
}

export const getVault = () => state

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useVault = () => useSyncExternalStore(subscribe, getVault)

/** 多个标签页排队写，一个写完另一个再读最新的 */
const exclusive = <T>(work: () => Promise<T>): Promise<T> =>
  navigator.locks.request(LOCK_NAME, work)

const index = (items: readonly Item[]) => new Map(items.map((item) => [item.id, item]))

const isStored = (vault: StoredVault) => parseBox(vault.box) && parseSealed(vault.sealed)

/** 打开网页时调用一次 */
export async function startVault() {
  try {
    const [vault, installSeen] = await Promise.all([readVault(), readInstallSeen()])
    if (!vault) set({ phase: 'new', installSeen })
    else set({ phase: isStored(vault) ? 'locked' : 'damaged', installSeen })
  } catch {
    // 浏览器禁止存储，或正处于不支持的隐私模式
    set({ phase: 'unavailable' })
  }
}

export function skipInstall() {
  set({ installSeen: true })
  writeInstallSeen().catch(() => {
    // 记不住也没关系，下次再显示一遍
  })
}

export function lock() {
  if (state.phase !== 'open') return
  session = null
  set({ phase: 'locked', items: NO_ITEMS, backupAt: null, draft: null })
}

const enter = (next: Session, payload: Payload, draft: Draft | null) => {
  session = next
  set({ phase: 'open', items: index(payload.items), backupAt: payload.backupAt, draft })
}

const sealPayload = (key: CryptoKey, items: Items, backupAt: number | null) =>
  seal(key, { items: [...items.values()], backupAt } satisfies Payload)

/** 第一次设密码，或从备份恢复。已经有数据时不会覆盖 */
export async function createVault(
  password: string,
  content: { items: Items; draft: Draft | null } = { items: NO_ITEMS, draft: null },
) {
  await exclusive(async () => {
    if (await readVault()) {
      set({ phase: 'locked' })
      throw new VaultLocked()
    }
    const { key, box } = await createKey(password)
    const sealed = await sealPayload(key, content.items, null)
    const draft = content.draft ? await seal(key, content.draft) : null
    await writeVault({ format: 1, box, sealed, revision: 1 }, draft)
    enter(
      { key, box, revision: 1 },
      { items: [...content.items.values()], backupAt: null },
      content.draft,
    )
  })
  channel.postMessage('created')
  // 申请不被系统自动清理；不给也能用，所以不管结果
  void navigator.storage.persist().catch(() => false)
}

async function readAll(key: CryptoKey, vault: StoredVault): Promise<Payload> {
  const payload = parsePayload(await unseal(key, vault.sealed))
  if (!payload) throw new Error('damaged')
  return payload
}

/** 密码不对时抛出 WrongPassword */
export async function unlock(password: string) {
  const vault = await readVault()
  if (!vault) {
    set({ phase: 'new' })
    return
  }
  const key = await openKey(password, vault.box)
  let payload: Payload
  try {
    payload = await readAll(key, vault)
  } catch {
    set({ phase: 'damaged' })
    return
  }
  enter({ key, box: vault.box, revision: vault.revision }, payload, await openDraft(key))
}

async function openDraft(key: CryptoKey): Promise<Draft | null> {
  const box = await readDraftBox()
  if (!box) return null
  try {
    return readDraft(await unseal(key, box))
  } catch {
    // 草稿坏了不该挡住打开月笺
    return null
  }
}

/** 确认密钥还有效，并换上别的标签页刚写的内容 */
async function refresh(): Promise<Session> {
  const current = session
  if (!current) throw new VaultLocked()
  const vault = await readVault()
  if (vault?.box.salt !== current.box.salt) {
    // 别的标签页改过密码或清空了，手里的密钥已经作废
    lock()
    if (!vault) set({ phase: 'new' })
    throw new VaultLocked()
  }
  if (vault.revision !== current.revision) {
    const payload = await readAll(current.key, vault)
    if (session !== current) throw new VaultLocked()
    session = { ...current, revision: vault.revision }
    set({ items: index(payload.items), backupAt: payload.backupAt })
  }
  return session ?? current
}

export interface Commit {
  changes: Item[]
  /** 改动前的样子，用来撤销 */
  before: Map<string, Item | undefined>
}

interface Write {
  items: Items
  backupAt?: number
  draft?: Draft | null
}

async function writeAll(build: (items: Items) => Write) {
  await exclusive(async () => {
    const current = await refresh()
    const write = build(state.items)
    const backupAt = write.backupAt ?? state.backupAt
    const revision = current.revision + 1
    const sealed = await sealPayload(current.key, write.items, backupAt)
    const draft = write.draft ? await seal(current.key, write.draft) : write.draft
    await writeVault({ format: 1, box: current.box, sealed, revision }, draft)
    // 写的过程中可能刚好锁定了，那就不要再放回内存
    if (session?.key !== current.key) return
    session = { ...current, revision }
    set({
      items: write.items,
      backupAt,
      ...(write.draft === undefined ? {} : { draft: write.draft }),
    })
  })
  channel.postMessage('changed')
}

/** 写入改动。写盘成功后才更新界面，失败时抛出错误、内容不变 */
export async function commit(build: (items: Items) => readonly Item[]): Promise<Commit> {
  const result: Commit = { changes: [], before: new Map() }
  await writeAll((items) => {
    const next = new Map(items)
    result.changes = [...build(items)]
    for (const item of result.changes) {
      result.before.set(item.id, items.get(item.id))
      next.set(item.id, item)
    }
    return { items: next }
  })
  return result
}

/** 导入：整份换成算好的结果 */
export const replaceItems = (build: (items: Items) => Items, draft?: Draft) =>
  writeAll((items) => ({
    items: build(items),
    // 本机已有草稿时保留本机的
    ...(draft && !state.draft ? { draft } : {}),
  }))

export const markBackup = (now: number) => writeAll((items) => ({ items, backupAt: now }))

let draftQueue: Promise<void> = Promise.resolve()

/** 存草稿或清掉草稿。按顺序写，后存的不会被先存的盖住 */
export function saveDraft(form: EntryForm | null, now: number): Promise<void> {
  const current = session
  if (!current) return Promise.resolve()
  const draft = form ? { form, savedAt: now } : null
  set({ draft })
  const write = async () => {
    const box = draft ? await seal(current.key, draft) : null
    await exclusive(async () => {
      const vault = await readVault()
      if (vault?.box.salt === current.box.salt) await writeDraftBox(box)
    })
  }
  draftQueue = draftQueue.then(write, write)
  return draftQueue
}

/** 换一把新的数据密钥，用它重新加密全部内容；中途失败时旧密码继续有效 */
export async function changePassword(oldPassword: string, newPassword: string) {
  await exclusive(async () => {
    const current = await refresh()
    await openKey(oldPassword, current.box)
    const { key, box } = await createKey(newPassword)
    const { items, backupAt } = state
    // 草稿可能是别的标签页刚存的，所以从本机重新读
    const draft = await openDraft(current.key)
    const revision = current.revision + 1
    const sealed = await sealPayload(key, items, backupAt)
    await writeVault({ format: 1, box, sealed, revision }, draft ? await seal(key, draft) : null)
    session = { key, box, revision }
  })
  channel.postMessage('rekeyed')
}

/** 清空全部数据。verify 为 null 表示忘记密码，从锁定页清空 */
export async function eraseVault(password: string | null) {
  await exclusive(async () => {
    if (password !== null) {
      const vault = await readVault()
      if (vault) await openKey(password, vault.box)
    }
    await eraseAll()
  })
  session = null
  set({ phase: 'new', items: NO_ITEMS, backupAt: null, draft: null })
  channel.postMessage('erased')
}

/** 当前内容做成备份文件的文字 */
export function exportBackup(parts: readonly Part[], now: Date): Promise<string> {
  if (!session) return Promise.reject(new VaultLocked())
  return buildBackup(
    session.key,
    session.box,
    { items: state.items.values(), draft: state.draft },
    parts,
    now,
  )
}

channel.addEventListener('message', (event) => {
  if (event.data === 'changed' && session) {
    exclusive(refresh).catch(() => {
      // 读不到最新内容时先用手里的，下次写入前还会再读一次
    })
  } else if (event.data === 'rekeyed') {
    lock()
  } else if (event.data === 'erased') {
    lock()
    set({ phase: 'new' })
  } else if (event.data === 'created' && state.phase === 'new') {
    set({ phase: 'locked' })
  }
})

export { WrongPassword }
