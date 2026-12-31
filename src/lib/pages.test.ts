import { parseDate } from '@internationalized/date'
import { describe, expect, it } from 'vitest'
import type { Item } from '../records/types'
import { buildDiary } from './diary'
import { backupOverdue } from './reminder'
import { emptyQuery, search } from './search'
import { sexByMonth, summaryOf, symptomCounts, tempSpans, weightPoints } from './stats'
import { itemsOf, make, period, prdPeriods } from './testing'
import { tipOf } from './tips'

const DAY = 86_400_000
const diaryOf = (...items: Item[]) => buildDiary(itemsOf(...items), parseDate('2026-12-10'))
/** 按周期天数从 2026-07-01 往后排 */
const byDays = (days: number[], length = 5) => {
  let start = parseDate('2026-07-01')
  return [0, ...days].map((d) => {
    start = start.add({ days: d })
    return period(start.toString(), start.add({ days: length - 1 }).toString())
  })
}
const symptom = (id: string, at: string, tags: string[], note = '') =>
  make('symptom', id, { at, tags, discharge: null, note })

describe('统计', () => {
  it('PRD 的例子：平均 28.3，最短 27，最长 30', () => {
    const s = summaryOf(diaryOf(...prdPeriods()), '6')
    expect(s.averageCycle?.toFixed(1)).toBe('28.3')
    expect([s.shortest, s.longest]).toEqual([27, 30])
    expect(s.averagePeriod?.toFixed(1)).toBe('5.1')
    expect(summaryOf(diaryOf(...prdPeriods()), '3').cycles).toHaveLength(2)
  })

  it('不计入平均的仍然列出来，但不影响数字', () => {
    const [first, ...rest] = byDays([28, 40, 28])
    if (!first || !rest[0]) throw new Error('缺数据')
    const s = summaryOf(diaryOf(first, { ...rest[0], excluded: true }, ...rest.slice(1)), 'all')
    expect(s.cycles).toHaveLength(3)
    expect([s.averageCycle, s.longest]).toEqual([28, 28])
  })

  it('没有数据时都是空的', () => {
    expect(summaryOf(diaryOf(), '6')).toMatchObject({ averageCycle: null, shortest: null })
    expect(tempSpans(diaryOf(), '6')).toEqual([])
  })

  it('体温按周期分段，不到两天的不画', () => {
    const temp = (day: string, celsius: number) =>
      make('temp', `temp:${day}`, { at: `${day}T07:00`, celsius })
    const spans = tempSpans(
      diaryOf(
        ...prdPeriods(),
        temp('2026-11-07', 36.4),
        temp('2026-11-20', 36.8),
        temp('2026-12-10', 36.4),
      ),
      '6',
    )
    expect(spans).toHaveLength(1)
    expect(spans[0]).toMatchObject({ periodDays: 5 })
    expect(spans[0]?.to.toString()).toBe('2026-12-03')
  })

  it('体重一天取最后一次；亲密按月数；症状排行', () => {
    const w = (id: string, at: string, kg: number) => make('weight', id, { at, kg })
    const s = (id: string, at: string) => make('sex', id, { at, protection: [], note: '' })
    const diary = diaryOf(
      w('a', '2026-12-01T20:00', 52),
      w('b', '2026-12-01T07:00', 51),
      s('c', '2026-12-01T20:00'),
      s('d', '2026-10-31T20:00'),
      symptom('e', '2026-12-01T20:00', ['preset:fatigue', 'preset:acne']),
      symptom('f', '2026-12-02T20:00', ['preset:fatigue']),
    )
    expect(weightPoints(diary, '6').map((p) => p.value)).toEqual([52])
    expect(sexByMonth(diary, '3').map((m) => m.count)).toEqual([1, 0, 1])
    expect(symptomCounts(diary, null).map((c) => [c.name, c.count])).toEqual([
      ['疲倦', 2],
      ['长痘', 1],
    ])
  })
})

describe('周期变化提示', () => {
  const tip = (items: Item[], dismissed = {}, now = 100 * DAY) =>
    tipOf(diaryOf(...items), dismissed, now)

  it('差别刚好 9 天不提示，超过才提示；数据不够不提示', () => {
    expect(tip(byDays([28, 28, 37]))).toBeNull()
    expect(tip(byDays([28, 28, 38]))?.ids).toEqual(['varied'])
    expect(tip(byDays([28, 38]))).toBeNull()
  })

  it('刚好 24 和 38 天不算偏短偏长，两次以上才提示', () => {
    expect(tip(byDays([24, 24]))).toBeNull()
    expect(tip(byDays([23, 28]))).toBeNull()
    expect(tip(byDays([23, 23]))?.ids).toEqual(['length'])
    expect(tip(byDays([39, 39]))?.ids).toEqual(['length'])
  })

  it('经期刚好 8 天不提示，两次 9 天提示', () => {
    expect(tip(byDays([28, 28], 8))).toBeNull()
    expect(tip(byDays([28, 28], 9))?.ids).toEqual(['long'])
  })

  it('几条合成一条；知道了以后 30 天内不再出现', () => {
    const items = byDays([23, 23, 39], 9)
    expect(tip(items)?.ids).toEqual(['varied', 'length', 'long'])
    expect(tip(items, { varied: 71 * DAY, length: 70 * DAY })?.ids).toEqual(['length', 'long'])
  })

  it('暂停预测时不提示', () => {
    const pause = make('pause', 'x', { start: '2026-12-01', end: null, reason: 'other' })
    expect(tip([...byDays([23, 23, 39]), pause])).toBeNull()
  })
})

describe('查询', () => {
  const diary = diaryOf(
    ...prdPeriods(),
    symptom('a', '2026-12-05T15:10', ['preset:headache'], '喝了热水 (好一点)'),
    make('note', 'b', { at: '2026-11-28T10:00', text: 'Hotpot 火锅' }),
    make('mood', 'c', { at: '2026-12-10T10:00', mood: 4, note: '' }),
  )
  const find = (query: Partial<typeof emptyQuery>, hidden: ('note' | 'mood')[] = []) =>
    search(diary, { ...emptyQuery, ...query }, hidden).map((g) => [
      g.month,
      g.rows.map((r) => r.recordId),
    ])

  it('按月分组，新的在上', () => {
    expect(find({ from: '2026-11-20' })).toEqual([
      ['2026-12', ['c', 'a', 'p-2026-12-04']],
      ['2026-11', ['b']],
    ])
  })

  it('搜症状名、备注、随手记；特殊符号按普通文字', () => {
    expect(find({ text: '头痛' })).toEqual([['2026-12', ['a']]])
    expect(find({ text: '(好' })).toEqual([['2026-12', ['a']]])
    expect(find({ text: 'hotpot' })).toEqual([['2026-11', ['b']]])
    expect(find({ text: '.*' })).toEqual([])
  })

  it('三种条件同时生效；隐藏的类型不出现', () => {
    expect(find({ types: ['note', 'mood'], to: '2026-12-01' })).toEqual([['2026-11', ['b']]])
    expect(find({ types: ['note'] }, ['note'])).toEqual([])
  })
})

describe('备份提醒', () => {
  const at = (updatedAt: number) =>
    itemsOf(make('note', 'n', { at: '2026-12-10T08:00', text: 'a' }, updatedAt))
  it('超过 7 天且之后有改动才提醒', () => {
    expect(backupOverdue(at(2 * DAY), DAY, 8 * DAY)).toBeNull()
    expect(backupOverdue(at(2 * DAY), DAY, 9 * DAY)).toBe(8)
    expect(backupOverdue(at(DAY / 2), DAY, 20 * DAY)).toBeNull()
  })
  it('从没备份过，从第一条算起；没有记录不提醒；改设置不算', () => {
    expect(backupOverdue(at(1000), null, 9 * DAY)).toBe(8)
    expect(backupOverdue(itemsOf(), null, 9 * DAY)).toBeNull()
    const setting = itemsOf(make('setting', 'setting:mode', { value: 'dark' }))
    expect(backupOverdue(setting, null, 99 * DAY)).toBeNull()
  })
})
