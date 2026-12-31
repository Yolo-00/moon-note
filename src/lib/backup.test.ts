import { beforeAll, describe, expect, it } from 'vitest'
import { emptyForm } from '../records/form'
import type { Item } from '../records/types'
import { BackupError, buildBackup, openBackup, parseBackupFile } from './backup'
import { createKey, openKey, passwordProblem, seal, WrongPassword, type KeyBox } from './crypto'
import { make, prdPeriods } from './testing'

const PASSWORD = '月亮-moon-1'
const NOW = Date.parse('2026-12-31T08:00:00Z')
const SECRET = '今天很开心的秘密'
const draft = { form: { ...emptyForm('note', '2026-12-10T08:00'), text: '写到一半' }, savedAt: 1 }
const items: Item[] = [
  ...prdPeriods(),
  make('note', 'n', { at: '2026-12-10T08:00', text: SECRET }),
  make('setting', 'setting:theme', { value: 'moon-white' }),
]
let key: CryptoKey
let box: KeyBox

beforeAll(async () => {
  ;({ key, box } = await createKey(PASSWORD))
})

const build = (parts: Parameters<typeof buildBackup>[3], source = { items, draft }) =>
  buildBackup(key, box, source, parts, new Date(NOW))
const open = (text: string, password = PASSWORD) => openBackup(parseBackupFile(text), password, NOW)
const problemOf = async (work: () => unknown) => {
  try {
    await work()
  } catch (error) {
    return error instanceof BackupError ? error.problem : 'other'
  }
  return 'none'
}
/** 用正确的密钥封一份内容不对的文件 */
const forge = async (content: object, contains = ['records']) => {
  const file = JSON.parse(await build(['records'])) as object
  return JSON.stringify({ ...file, contains, sealed: await seal(key, content) })
}

describe('密码规则', () => {
  it.each([
    ['abc1234', '至少要 8 位，还差 1 位。'],
    ['12345678', '不能全是数字，加几个字母或文字。'],
    ['１２３４５６７８９', '不能全是数字，加几个字母或文字。'],
    ['abcd1234', null],
    ['月亮很圆今天很好', null],
  ])('%s', (password, expected) => {
    expect(passwordProblem(password)).toBe(expected)
  })
})

describe('备份', () => {
  it('导出再打开，内容一样，草稿也在', async () => {
    const content = await open(await build(['records', 'settings', 'draft']))
    expect([...content.records, ...content.settings]).toEqual(items)
    expect(content.draft).toEqual(draft)
    expect(content.contains).toEqual(['records', 'settings', 'draft'])
  })

  it('文件里找不到原文', async () => {
    const text = await build(['records', 'settings', 'draft'])
    expect(text).not.toContain(SECRET)
    expect(text).not.toContain('moon-white')
    expect(text).not.toContain('2026-12-04')
  })

  it('只要记录、只要设置；没有草稿就不写', async () => {
    expect((await open(await build(['records']))).settings).toEqual([])
    expect((await open(await build(['settings']))).records).toEqual([])
    const none = await build(['records', 'draft'], { items, draft: null } as never)
    expect(parseBackupFile(none).contains).toEqual(['records'])
  })

  it('每次加密结果都不同', async () => {
    expect(await build(['records'])).not.toBe(await build(['records']))
  })

  it('密码不对、不是备份、更新的版本、损坏，各有各的说法', async () => {
    const text = await build(['records'])
    const file = JSON.parse(text) as { sealed: { data: string }; box: KeyBox }
    const change = (patch: object) => JSON.stringify({ ...file, ...patch })
    expect(await problemOf(() => open(text, 'wrong-password'))).toBe('password')
    expect(await problemOf(() => open('不是 JSON'))).toBe('not-backup')
    expect(await problemOf(() => open('{"app":"other"}'))).toBe('not-backup')
    expect(await problemOf(() => open(change({ format: 2 })))).toBe('newer')
    expect(await problemOf(() => open(change({ contains: ['settings'] })))).toBe('damaged')
    expect(await problemOf(() => open(change({ contains: ['records', '别的'] })))).toBe('damaged')
    const data = `${file.sealed.data.startsWith('A') ? 'B' : 'A'}${file.sealed.data.slice(1)}`
    expect(await problemOf(() => open(change({ sealed: { ...file.sealed, data } })))).toBe(
      'damaged',
    )
  })

  it.each([1, 599_999, 5_000_001, 1e12, '600000', null])(
    '运算次数 %s 不接受',
    async (iterations) => {
      const file = JSON.parse(await build(['records'])) as object
      const text = JSON.stringify({ ...file, box: { ...box, iterations } })
      expect(await problemOf(() => open(text))).toBe('damaged')
    },
  )

  it.each([
    ['缺字段', { id: 'a', kind: 'mood', createdAt: 1, updatedAt: 1, mood: 3 }],
    ['不认识的类型', { id: 'a', kind: 'photo', createdAt: 1, updatedAt: 1 }],
    ['原型上的名字', { id: 'a', kind: 'constructor', createdAt: 1, updatedAt: 1 }],
    [
      '超长',
      {
        id: 'a',
        kind: 'note',
        createdAt: 1,
        updatedAt: 1,
        at: '2026-12-10T08:00',
        text: 'x'.repeat(10_001),
      },
    ],
    [
      '编号和日期对不上',
      {
        id: 'temp:2026-12-09',
        kind: 'temp',
        createdAt: 1,
        updatedAt: 1,
        at: '2026-12-10T08:00',
        celsius: 36.5,
      },
    ],
  ])('有一条%s，就整份不导入', async (_, bad) => {
    const text = await forge({ contains: ['records'], items: [...prdPeriods(), bad] })
    expect(await problemOf(() => open(text))).toBe('damaged')
  })

  it('编号重复的不导入', async () => {
    const [one] = prdPeriods()
    const text = await forge({ contains: ['records'], items: [one, one] })
    expect(await problemOf(() => open(text))).toBe('damaged')
  })

  it('多余的字段会去掉', async () => {
    const extra = {
      ...make('note', 'n', { at: '2026-12-10T08:00', text: 'a' }),
      evil: '<img onerror>',
    }
    const { records } = await open(await forge({ contains: ['records'], items: [extra] }))
    expect(records[0]).not.toHaveProperty('evil')
  })

  it('不认识的设置和主题跳过，其余照常', async () => {
    const list = [
      make('setting', 'setting:theme', { value: '没有的主题' }),
      make('setting', 'setting:future', { value: 1 }),
      make('setting', 'setting:autoLock', { value: 5 }),
    ]
    const text = await forge({ contains: ['settings'], items: list }, ['settings'])
    const content = await open(text)
    expect(content.settings.map((s) => s.id)).toEqual(['setting:autoLock'])
    expect(content.skippedSettings).toBe(true)
  })

  it('有未来的修改时间会指出来', async () => {
    const at = (updatedAt: number) =>
      forge({
        contains: ['records'],
        items: [make('mood', 'm', { at: '2026-12-10T08:00', mood: 1, note: '' }, updatedAt)],
      })
    expect((await open(await at(NOW + 86_400_000))).fromFuture).toBe(false)
    expect((await open(await at(NOW + 86_400_001))).fromFuture).toBe(true)
  })

  it('密钥不能从浏览器里取出来；密码不对打不开', async () => {
    const opened = await openKey(PASSWORD, box)
    expect(opened.extractable).toBe(false)
    await expect(crypto.subtle.exportKey('raw', opened)).rejects.toThrow()
    await expect(openKey('wrong-password', box)).rejects.toBeInstanceOf(WrongPassword)
  })
})
