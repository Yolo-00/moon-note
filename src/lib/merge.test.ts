import { describe, expect, it } from 'vitest'
import type { Item } from '../records/types'
import { mergeItems, newer } from './merge'
import { itemsOf, make, period } from './testing'

const NOW = 5000
const mood = (id: string, value: number, updatedAt: number) =>
  make('mood', id, { at: '2026-12-10T08:00', mood: value, note: '' }, updatedAt)
const dead = (id: string, updatedAt: number): Item => ({
  id,
  kind: 'mood',
  createdAt: 1000,
  updatedAt,
  deletedAt: updatedAt,
})
const merge = (a: Item[], b: Item[]) => mergeItems(itemsOf(...a), b, NOW)
const sorted = (items: Map<string, Item>) =>
  [...items.values()].sort((a, b) => (a.id < b.id ? -1 : 1))

describe('合并', () => {
  it('只有一边有：保留；较新的盖掉较旧的，包括删除', () => {
    const result = merge(
      [mood('a', 1, 10), mood('b', 1, 10), mood('c', 1, 10)],
      [mood('b', 2, 20), dead('c', 20), mood('d', 3, 10)],
    )
    expect(result).toMatchObject({ added: 1, updated: 1, deleted: 1, overlaps: [] })
    expect(result.items.get('b')).toMatchObject({ mood: 2 })
    expect(result.items.get('c')?.deletedAt).toBe(20)
  })

  it('本机较新时不动；删掉的不会被旧备份带回来', () => {
    expect(
      merge([mood('a', 1, 30), dead('b', 30)], [mood('a', 2, 20), mood('b', 2, 20)]),
    ).toMatchObject({
      added: 0,
      updated: 0,
      deleted: 0,
    })
  })

  it('时间一样内容不同：删除优先，否则两边都取固定的一份', () => {
    expect(newer(mood('a', 1, 10), dead('a', 10)).deletedAt).toBe(10)
    const [x, y] = [mood('a', 1, 10), mood('a', 2, 10)]
    expect(newer(x, y)).toEqual(newer(y, x))
  })

  it('A 合 B 与 B 合 A 一样；再导入一次没有变化', () => {
    const a = [mood('a', 1, 10), dead('b', 40), period('2026-12-04', '2026-12-08')]
    const b = [
      mood('a', 2, 20),
      mood('b', 2, 30),
      { ...period('2026-12-03', '2026-12-07'), id: 'q' },
    ]
    const ab = merge(a, b)
    const ba = merge(b, a)
    expect(sorted(ab.items)).toEqual(sorted(ba.items))
    expect(mergeItems(ab.items, b, NOW + 1)).toMatchObject({ added: 0, updated: 0, deleted: 0 })
    expect(mergeItems(ab.items, [...ab.items.values()], NOW + 1).items).toEqual(ab.items)
  })

  it('重叠的经期合成一次，并说明两边原来是哪几天', () => {
    const { items, overlaps } = merge(
      [period('2026-12-04', '2026-12-08', { excluded: true })],
      [period('2026-12-03', '2026-12-07')],
    )
    expect(overlaps).toHaveLength(1)
    expect(overlaps[0]).toMatchObject({
      local: { start: '2026-12-04', end: '2026-12-08' },
      incoming: { start: '2026-12-03', end: '2026-12-07' },
      merged: { start: '2026-12-03', end: '2026-12-08' },
    })
    expect(items.get('p-2026-12-03')).toMatchObject({ excluded: true, updatedAt: NOW })
    expect(items.get('p-2026-12-04')?.deletedAt).toBe(NOW)
  })

  it('一边没结束、一边有结束日：取有的', () => {
    const { overlaps } = merge(
      [period('2026-12-04', null)],
      [{ ...period('2026-12-04', '2026-12-08'), id: 'z' }],
    )
    expect(overlaps[0]?.merged).toMatchObject({ start: '2026-12-04', end: '2026-12-08' })
  })

  it('很久以前忘了记结束的那次，不会和后面的连成一大段', () => {
    const { items, overlaps } = merge(
      [period('2026-11-06', null)],
      [period('2026-12-04', '2026-12-08')],
    )
    expect(overlaps).toEqual([])
    expect(items.get('p-2026-11-06')).toMatchObject({ end: '2026-11-10', endEstimated: true })
  })

  it('三次连着重叠也能合成一次', () => {
    const { items } = merge(
      [period('2026-12-04', '2026-12-06'), period('2026-12-08', '2026-12-10')],
      [period('2026-12-05', '2026-12-09')],
    )
    const live = [...items.values()].filter((i) => i.deletedAt === undefined)
    expect(live).toHaveLength(1)
    expect(live[0]).toMatchObject({ start: '2026-12-04', end: '2026-12-10' })
  })
})
