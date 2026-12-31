import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { KeyBox, Sealed } from '../lib/crypto'

/** 存在本机的内容：除了锁好的密钥和版本号，其余都是密文 */
export interface StoredVault {
  format: 1
  box: KeyBox
  sealed: Sealed
  /** 每写一次加 1，用来发现别的标签页写过 */
  revision: number
}

interface Schema extends DBSchema {
  vault: { key: 'main'; value: StoredVault }
  draft: { key: 'main'; value: Sealed }
  meta: { key: 'installSeen'; value: boolean }
}

let db: Promise<IDBPDatabase<Schema>> | undefined

const open = () => {
  db ??= openDB<Schema>('moon-note', 1, {
    upgrade(database) {
      database.createObjectStore('vault')
      database.createObjectStore('draft')
      database.createObjectStore('meta')
    },
    terminated() {
      db = undefined
    },
  })
  db.catch(() => {
    db = undefined
  })
  return db
}

export const readVault = async () => (await open()).get('vault', 'main')
export const readDraftBox = async () => (await open()).get('draft', 'main')

/** 密钥和草稿一起写，要么都成功要么都不变。draft 为 undefined 表示不动草稿 */
export async function writeVault(vault: StoredVault, draft?: Sealed | null) {
  const tx = (await open()).transaction(['vault', 'draft'], 'readwrite')
  // 有一步失败时整个事务会撤销，由 tx.done 报出来
  const steps: Promise<unknown>[] = [tx.objectStore('vault').put(vault, 'main')]
  if (draft === null) steps.push(tx.objectStore('draft').delete('main'))
  else if (draft) steps.push(tx.objectStore('draft').put(draft, 'main'))
  await Promise.all([...steps, tx.done])
}

export async function writeDraftBox(draft: Sealed | null) {
  const database = await open()
  if (draft) await database.put('draft', draft, 'main')
  else await database.delete('draft', 'main')
}

export async function eraseAll() {
  const tx = (await open()).transaction(['vault', 'draft'], 'readwrite')
  await Promise.all([tx.objectStore('vault').clear(), tx.objectStore('draft').clear(), tx.done])
}

export const readInstallSeen = async () =>
  (await (await open()).get('meta', 'installSeen')) ?? false

export const writeInstallSeen = async () => {
  await (await open()).put('meta', true, 'installSeen')
}
