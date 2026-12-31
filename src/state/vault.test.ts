import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { openBackup, parseBackupFile } from '../lib/backup'
import { itemsOf, make } from '../lib/testing'
import { emptyForm } from '../records/form'

// Node 里没有这个接口，浏览器都有
Object.defineProperty(navigator, 'storage', {
  value: { persist: () => Promise.resolve(true) },
})

const PASSWORD = '月亮-moon-1'
const note = (id: string, text = id) => make('note', id, { at: '2026-12-10T08:00', text })
const form = { ...emptyForm('note', '2026-12-10T08:00'), text: '写到一半' }

/** 每次重新载入模块，相当于新开一个标签页 */
async function tab() {
  vi.resetModules()
  const vault = await import('./vault')
  await vault.startVault()
  return vault
}

beforeEach(async () => {
  await (await tab()).eraseVault(null)
  // 让上面那次清空的广播先送达
  await new Promise((resolve) => setTimeout(resolve, 20))
})

describe('密码和存储', () => {
  it('设密码、保存、锁定、再打开；锁定后内存里没有内容', async () => {
    const a = await tab()
    expect(a.getVault().phase).toBe('new')
    await a.createVault(PASSWORD)
    await a.commit(() => [note('一')])
    a.lock()
    expect(a.getVault()).toMatchObject({ phase: 'locked', draft: null })
    expect(a.getVault().items.size).toBe(0)
    await expect(a.unlock('wrong-password')).rejects.toBeInstanceOf(a.WrongPassword)
    expect(a.getVault().phase).toBe('locked')
    await a.unlock(PASSWORD)
    expect(a.getVault().items.get('一')).toMatchObject({ text: '一' })
  })

  it('锁定后不能写入', async () => {
    const a = await tab()
    await a.createVault(PASSWORD)
    a.lock()
    await expect(a.commit(() => [note('一')])).rejects.toBeInstanceOf(a.VaultLocked)
  })

  it('已经有数据时，不能再建一份盖掉', async () => {
    const a = await tab()
    const b = await tab()
    await a.createVault(PASSWORD)
    await expect(b.createVault('another-pass')).rejects.toThrow()
    await a.commit(() => [note('一')])
    expect(a.getVault().items.size).toBe(1)
  })

  it('两个标签页都写，一条不丢', async () => {
    const a = await tab()
    await a.createVault(PASSWORD)
    const b = await tab()
    await b.unlock(PASSWORD)
    await Promise.all([
      a.commit(() => [note('甲')]),
      b.commit(() => [note('乙')]),
      a.commit(() => [note('丙')]),
    ])
    const c = await tab()
    await c.unlock(PASSWORD)
    expect([...c.getVault().items.keys()].sort()).toEqual(['丙', '乙', '甲'])
    await vi.waitFor(() => {
      expect(b.getVault().items.size).toBe(3)
    })
  })

  it('写盘失败：报错，界面和本机内容都不变', async () => {
    const a = await tab()
    await a.createVault(PASSWORD)
    await a.commit(() => [note('一')])
    const put = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(() => {
      throw new DOMException('满了', 'QuotaExceededError')
    })
    await expect(a.commit(() => [note('二')])).rejects.toThrow()
    put.mockRestore()
    expect(a.getVault().items.size).toBe(1)
    await a.commit(() => [note('三')])
    expect(a.getVault().items.size).toBe(2)
  })
})

describe('修改密码', () => {
  it('新密码能打开，旧的不能；草稿还在；别的标签页马上锁定', async () => {
    const a = await tab()
    await a.createVault(PASSWORD)
    await a.commit(() => [note('一')])
    await a.saveDraft(form, 5)
    const b = await tab()
    await b.unlock(PASSWORD)
    await a.changePassword(PASSWORD, 'new-password')
    await vi.waitFor(() => {
      expect(b.getVault().phase).toBe('locked')
    })
    await a.commit(() => [note('二')])
    a.lock()
    await expect(a.unlock(PASSWORD)).rejects.toBeInstanceOf(a.WrongPassword)
    await a.unlock('new-password')
    expect(a.getVault().items.size).toBe(2)
    expect(a.getVault().draft).toEqual({ form, savedAt: 5 })
  })

  it('旧密码不对：什么都不变', async () => {
    const a = await tab()
    await a.createVault(PASSWORD)
    await expect(a.changePassword('wrong-password', 'new-password')).rejects.toBeInstanceOf(
      a.WrongPassword,
    )
    a.lock()
    await a.unlock(PASSWORD)
    expect(a.getVault().phase).toBe('open')
  })

  it('写到一半失败：旧密码和数据不变', async () => {
    const a = await tab()
    await a.createVault(PASSWORD)
    await a.commit(() => [note('一')])
    const put = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(() => {
      throw new DOMException('满了', 'QuotaExceededError')
    })
    await expect(a.changePassword(PASSWORD, 'new-password')).rejects.toThrow()
    put.mockRestore()
    await a.commit(() => [note('二')])
    a.lock()
    await a.unlock(PASSWORD)
    expect(a.getVault().items.size).toBe(2)
  })

  it('换了数据密钥：旧备份里的密钥打不开新备份，旧备份自己仍能打开', async () => {
    const a = await tab()
    await a.createVault(PASSWORD)
    await a.commit(() => [note('一')])
    const before = parseBackupFile(await a.exportBackup(['records'], new Date()))
    await a.changePassword(PASSWORD, 'new-password')
    const after = parseBackupFile(await a.exportBackup(['records'], new Date()))
    expect((await openBackup(before, PASSWORD, Date.now())).records).toHaveLength(1)
    await expect(openBackup({ ...after, box: before.box }, PASSWORD, Date.now())).rejects.toThrow(
      'damaged',
    )
    expect((await openBackup(after, 'new-password', Date.now())).records).toHaveLength(1)
  })
})

describe('草稿和恢复', () => {
  it('锁定后草稿还在；不要了就没有', async () => {
    const a = await tab()
    await a.createVault(PASSWORD)
    void a.saveDraft({ ...form, text: '旧' }, 4)
    const saved = a.saveDraft(form, 5)
    a.lock()
    await saved
    await a.unlock(PASSWORD)
    expect(a.getVault().draft?.form.text).toBe('写到一半')
    await a.saveDraft(null, 6)
    a.lock()
    await a.unlock(PASSWORD)
    expect(a.getVault().draft).toBeNull()
  })

  it('从备份恢复：沿用备份的密码', async () => {
    const a = await tab()
    await a.createVault(PASSWORD, { items: itemsOf(note('一')), draft: { form, savedAt: 1 } })
    a.lock()
    await a.unlock(PASSWORD)
    expect(a.getVault()).toMatchObject({ phase: 'open', draft: { savedAt: 1 } })
  })

  it('清空要密码；清空后回到第一次打开', async () => {
    const a = await tab()
    await a.createVault(PASSWORD)
    await expect(a.eraseVault('wrong-password')).rejects.toBeInstanceOf(a.WrongPassword)
    expect(a.getVault().phase).toBe('open')
    await a.eraseVault(PASSWORD)
    expect((await tab()).getVault().phase).toBe('new')
  })
})
