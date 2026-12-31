import { parseDate } from '@internationalized/date'
import { describe, expect, it } from 'vitest'
import { itemsOf, make, period, prdPeriods } from '../lib/testing'
import { emptyForm, parseDraft, parseNumber, type EntryForm } from './form'
import { entryList, parseItem } from './registry'
import { buildDelete, buildSave, buildUndo, editForm, openForm } from './save'
import type { EntryId, Item, Items } from './types'

const NOW = 9000
const LOCAL_NOW = '2026-12-10T21:00'
const TODAY = parseDate('2026-12-10')
const AT = '2026-12-10T08:00'
const form = (type: EntryId, extra: Partial<EntryForm> = {}) => ({
  ...emptyForm(type, AT),
  ...extra,
})
const save = (f: EntryForm, items: Items = itemsOf()) => buildSave(f, items, NOW, LOCAL_NOW)
const changesOf = (f: EntryForm, items?: Items): Item[] => {
  const result = save(f, items)
  if (!result.ok) throw new Error(result.message)
  return result.changes
}
const messageOf = (f: EntryForm, items?: Items) => {
  const result = save(f, items)
  return result.ok ? '' : result.message
}

describe('校验外部数据', () => {
  const stamp = { id: 'a', createdAt: 1, updatedAt: 1 }

  it.each([
    [{ ...stamp, kind: 'note', at: AT, text: '<img onerror=alert(1)>' }, true],
    [{ ...stamp, kind: 'note', at: '2026-02-30T10:00', text: '' }, false],
    [{ ...stamp, kind: 'note', at: '2026-12-10', text: '' }, false],
    [{ ...stamp, kind: 'note', at: '2026-12-10T25:00', text: '' }, false],
    [{ ...stamp, kind: 'sex', at: AT, protection: ['condom', 'condom'], note: '' }, false],
    [{ ...stamp, kind: 'sex', at: AT, protection: ['未知'], note: '' }, false],
    [{ ...stamp, kind: 'sex', at: AT, protection: ['pill'], note: 'x'.repeat(2001) }, false],
    [{ ...stamp, kind: 'mood', at: AT, mood: 6, note: '' }, false],
    [{ ...stamp, kind: 'mood', at: AT, mood: 2.5, note: '' }, false],
    [{ ...stamp, kind: 'weight', at: AT, kg: 52.15 }, false],
    [{ ...stamp, kind: 'weight', at: AT, kg: NaN }, false],
    [{ ...stamp, kind: 'weight', at: AT, kg: 52.1 }, true],
    [{ ...stamp, kind: 'temp', id: 'temp:2026-12-10', at: AT, celsius: 36.42 }, true],
    [
      {
        ...stamp,
        kind: 'period',
        start: '2026-12-04',
        end: '2026-12-03',
        endEstimated: false,
        excluded: false,
      },
      false,
    ],
    [{ ...stamp, kind: 'symptomDef', name: ' ', hidden: false }, false],
    [{ ...stamp, kind: 'symptomDef', name: '膝盖酸', hidden: false }, true],
    [{ ...stamp, kind: 'pause', start: '2026-12-01', end: null, reason: '别的' }, false],
    [{ ...stamp, kind: 'mood', deletedAt: 5 }, true],
    [{ ...stamp, kind: 'mood', deletedAt: '5' }, false],
    [{ ...stamp, updatedAt: -1, kind: 'mood', deletedAt: 5 }, false],
    [{ ...stamp, kind: 'setting', value: 1 }, false],
    [null, false],
    [[], false],
  ])('%#', (raw, ok) => {
    expect(parseItem(raw) !== undefined).toBe(ok)
  })

  it('已删除的只留标记，不带内容', () => {
    const dead = parseItem({ ...stamp, kind: 'note', deletedAt: 5, text: '还在' })
    expect(dead).toEqual({ ...stamp, kind: 'note', deletedAt: 5 })
  })

  it('草稿：多余的去掉，类型不对的不要', () => {
    const draft = { form: { ...form('mood'), evil: 1 }, savedAt: 3 }
    expect(parseDraft(draft)).toEqual({ form: form('mood'), savedAt: 3 })
    expect(parseDraft({ ...draft, form: { ...form('mood'), mood: 9 } })).toBeUndefined()
    expect(parseDraft({ form: form('mood') })).toBeUndefined()
  })
})

describe('数字输入', () => {
  it.each([
    ['52.1', 52.1],
    ['52。1', 52.1],
    [' 52 ', 52],
    ['52.15', null],
    ['19.9', null],
    ['1e2', null],
    ['', null],
    ['-52', null],
  ])('%s', (text, value) => {
    expect(parseNumber(text, 20, 300, 1)).toBe(value)
  })
})

describe('保存', () => {
  it('八种都登记了，名字不重复', () => {
    expect(entryList.map((e) => e.name)).toEqual([
      '经期',
      '亲密',
      '症状',
      '心情',
      '随手记',
      '体重',
      '体温',
      '试纸',
    ])
  })

  it.each([
    [form('mood'), '还没有选心情。'],
    [form('note', { text: '  ' }), '还没有写内容。'],
    [form('symptom'), '还没有选症状或白带。'],
    [form('test'), '还没有选结果。'],
    [form('weight', { number: '5' }), '请填 20 到 300 之间的数，最多一位小数。'],
    [form('temp', { number: '43' }), '请填 34 到 42 之间的数，最多两位小数。'],
    [form('sex', { at: '2026-12-10T21:01' }), '不能记未来的时间。'],
    [form('period', { start: '2026-12-11' }), '不能记未来的日子。'],
    [form('period', { start: '2026-12-04', end: '2026-12-03' }), '结束日不能早于开始日。'],
  ])('填得不对时说清楚原因 %#', (f, message) => {
    expect(messageOf(f)).toBe(message)
  })

  it('只记白带不选症状也可以', () => {
    expect(changesOf(form('symptom', { discharge: 2 }))[0]).toMatchObject({
      tags: [],
      discharge: 2,
    })
  })

  it('经期重叠时说明和哪一次重叠；上次没结束不能开始新的', () => {
    const items = itemsOf(...prdPeriods())
    const overlap = save(form('period', { start: '2026-12-07', end: '2026-12-10' }), items)
    expect(overlap).toMatchObject({ ok: false, clash: { id: 'p-2026-12-04' } })
    expect(messageOf(form('period', { start: '2026-12-07', end: '2026-12-10' }), items)).toContain(
      '和 12月4日至8日 的经期重叠了',
    )
    const open = itemsOf(period('2026-12-04', null))
    expect(messageOf(form('period', { start: '2026-12-10' }), open)).toContain(
      '先记下那一次的结束日',
    )
    expect(messageOf(form('period', { start: '2026-12-09', end: null }), items)).toBe('')
  })

  it('经期和当天的经量一起存；都不选就删掉那天的', () => {
    const f = form('period', {
      start: '2026-12-04',
      end: '2026-12-08',
      flowDate: '2026-12-08',
      flow: 1,
      pain: 0,
    })
    const changes = changesOf(f)
    expect(changes.map((c) => c.kind)).toEqual(['period', 'flow'])
    const items = itemsOf(...changes)
    const id = changes[0]?.id ?? ''
    const again = changesOf(
      { ...editForm(id, items, '2026-12-08T00:00'), flow: null, pain: null },
      items,
    )
    expect(again[1]).toMatchObject({ id: 'flow:2026-12-08', deletedAt: NOW + 1 })
  })

  it('修改经期不会丢掉“不计入平均”', () => {
    const items = itemsOf(period('2026-12-04', '2026-12-08', { excluded: true }))
    const changed = changesOf({ ...editForm('p-2026-12-04', items, AT), end: '2026-12-07' }, items)
    expect(changed[0]).toMatchObject({ end: '2026-12-07', excluded: true })
  })

  it('体温一天一条：同一天再记就是改那一条，改日期就换一条', () => {
    const items = itemsOf(...changesOf(form('temp', { number: '36.42' })))
    expect(openForm('temp', AT, items, TODAY)).toMatchObject({
      id: 'temp:2026-12-10',
      number: '36.42',
    })
    const moved = changesOf(
      { ...editForm('temp:2026-12-10', items, AT), at: '2026-12-09T07:00' },
      items,
    )
    expect(moved.map((c) => [c.id, c.deletedAt !== undefined])).toEqual([
      ['temp:2026-12-10', true],
      ['temp:2026-12-09', false],
    ])
  })

  it('进行中的经期，点“经期”是接着记那一次', () => {
    const items = itemsOf(period('2026-12-08', null))
    expect(openForm('period', AT, items, TODAY)).toMatchObject({
      id: 'p-2026-12-08',
      flowDate: '2026-12-10',
    })
    expect(openForm('period', '2026-12-01T08:00', items, TODAY).id).toBeNull()
  })

  it('删除经期时，那几天的经量一起删', () => {
    const items = itemsOf(
      ...prdPeriods(),
      make('flow', 'flow:2026-12-05', { date: '2026-12-05', flow: 2, pain: null }),
      make('flow', 'flow:2026-11-07', { date: '2026-11-07', flow: 2, pain: null }),
    )
    const gone = buildDelete('p-2026-12-04', items, NOW, '2026-12-10')
    expect(gone.map((i) => i.id)).toEqual(['p-2026-12-04', 'flow:2026-12-05'])
    expect(gone[0]).not.toHaveProperty('start')
  })

  it('撤销新增等于删除，撤销修改换回原来的内容，时间都更新', () => {
    const old = make('note', 'n', { at: AT, text: '旧' })
    const changed = { ...old, text: '新', updatedAt: NOW }
    const added = make('note', 'm', { at: AT, text: '加' }, NOW)
    const undo = buildUndo(
      [changed, added],
      new Map<string, Item | undefined>([
        ['n', old],
        ['m', undefined],
      ]),
      NOW,
    )
    expect(undo[0]).toMatchObject({ text: '旧', updatedAt: NOW + 1 })
    expect(undo[1]).toMatchObject({ id: 'm', deletedAt: NOW + 1 })
  })

  it('设备时间被调回去，改过的仍然比原来的新', () => {
    const items = itemsOf(make('note', 'n', { at: AT, text: '旧' }, NOW + 500))
    expect(changesOf({ ...editForm('n', items, AT), text: '新' }, items)[0]?.updatedAt).toBe(
      NOW + 501,
    )
  })
})
