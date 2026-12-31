import { parseDate } from '@internationalized/date'
import { describe, expect, it } from 'vitest'
import { buildDiary, rowsOn } from './diary'
import { itemsOf, make, period, prdPeriods } from './testing'
import type { Item } from '../records/types'

const diaryOf = (today: string, ...items: Item[]) => buildDiary(itemsOf(...items), parseDate(today))
const pause = (start: string, end: string | null) =>
  make('pause', 'pause', { start, end, reason: 'nursing' })
const daysOf = (diary: ReturnType<typeof diaryOf>, kind: string) =>
  [...diary.marks].filter(([, m]) => m.kind === kind).map(([day]) => day)

describe('周期和预测', () => {
  it('PRD 的例子算出来完全一致', () => {
    const diary = diaryOf('2026-12-10', ...prdPeriods())
    expect(diary.cycles.map((c) => c.days)).toEqual([29, 28, 27, 30, 28, 28])
    expect(diary.forecast).toMatchObject({ status: 'normal', cycleLength: 28, usesDefault: false })
    expect(diary.forecast.next?.toString()).toBe('2027-01-01')
    expect(diary.marks.get('2026-12-18')?.kind).toBe('ovulation')
    expect(diary.marks.get('2026-12-12')).toBeUndefined()
    expect(diary.marks.get('2026-12-13')).toEqual({ kind: 'fertile', first: true, last: false })
    expect(diary.marks.get('2026-12-19')).toEqual({ kind: 'fertile', first: false, last: true })
    expect(diary.marks.get('2026-12-20')).toBeUndefined()
  })

  it('没有记录时没有任何预测', () => {
    const diary = diaryOf('2026-12-10')
    expect(diary.forecast).toMatchObject({ status: 'none', next: null })
    expect(diary.marks.size).toBe(0)
    expect(diary.view.lines.value).toBe('还没有记录')
  })

  it('只有一次记录：按 28 天、经期 5 天估', () => {
    const { forecast } = diaryOf('2026-12-10', period('2026-12-04', null))
    expect(forecast).toMatchObject({ cycleLength: 28, usesDefault: true, periodLength: 5 })
  })

  it('漏记造成的长周期、太短的周期不算', () => {
    const diary = diaryOf(
      '2026-12-10',
      period('2026-06-01', '2026-06-05'),
      period('2026-09-01', '2026-09-05'),
      period('2026-10-01', '2026-10-05'),
      period('2026-10-15', '2026-10-17'),
      period('2026-12-14', '2026-12-15'),
    )
    expect(diary.cycles.map((c) => [c.days, c.skip])).toEqual([
      [92, 'gap'],
      [30, null],
      [14, 'gap'],
      [60, null],
    ])
    expect(diary.forecast.cycleLength).toBe(45)
  })

  it('手动排除后立刻重算；全部排除时按默认估', () => {
    const [first, second, third] = prdPeriods().slice(-3)
    if (!first || !second || !third) throw new Error('缺数据')
    expect(diaryOf('2026-12-10', { ...first, excluded: true }, second, third).cycles[0]?.skip).toBe(
      'excluded',
    )
    const none = diaryOf(
      '2026-12-10',
      { ...first, excluded: true },
      { ...second, excluded: true },
      third,
    )
    expect(none.forecast).toMatchObject({ cycleLength: 28, usesDefault: true })
  })

  it('平均只取最近 6 个', () => {
    const starts = ['2026-05-01', ...prdPeriods().map((p) => p.start)]
    const diary = diaryOf('2026-12-10', ...starts.map((s) => period(s, s)))
    expect(diary.cycles).toHaveLength(7)
    expect(diary.forecast.cycleLength).toBe(28)
  })

  it('估算的结束日不计入平均经期', () => {
    const { forecast } = diaryOf(
      '2026-12-10',
      period('2026-11-06', '2026-11-12'),
      period('2026-12-04', '2026-12-08', { endEstimated: true }),
    )
    expect(forecast.periodLength).toBe(7)
  })

  it('进行中的经期显示到今天，后面几天用预测色', () => {
    const diary = diaryOf('2026-12-06', period('2026-12-04', null))
    expect(daysOf(diary, 'period')).toEqual(['2026-12-04', '2026-12-05', '2026-12-06'])
    expect(daysOf(diary, 'predicted').slice(0, 2)).toEqual(['2026-12-07', '2026-12-08'])
  })

  it('推迟时只留原来那次预测，不再往后猜', () => {
    const diary = diaryOf('2027-01-04', ...prdPeriods())
    expect(diary.view.lines).toMatchObject({ above: '比预计推迟', value: '3' })
    expect(daysOf(diary, 'predicted')).toEqual([
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
      '2027-01-04',
      '2027-01-05',
    ])
  })

  it('暂停期间没有预测，重叠的周期不计入', () => {
    const diary = diaryOf('2026-12-10', ...prdPeriods(), pause('2026-10-01', null))
    expect(diary.forecast.status).toBe('paused')
    expect(diary.view.lines).toMatchObject({ above: '哺乳期，10月1日起', value: '预测已暂停' })
    expect(daysOf(diary, 'predicted')).toEqual([])
    expect([...diary.marks.keys()].filter((d) => d > '2026-12-08')).toEqual([])
    expect(diary.cycles.map((c) => c.skip)).toEqual([
      null,
      null,
      null,
      'paused',
      'paused',
      'paused',
    ])
  })

  it('恢复后等下一次经期；有了新经期就重新预测', () => {
    const waiting = diaryOf('2026-12-10', ...prdPeriods(), pause('2026-12-05', '2026-12-09'))
    expect(waiting.forecast.status).toBe('waiting')
    expect(waiting.view.lines.below).toBe('记录下一次经期后开始预测')
    const back = diaryOf('2026-12-10', ...prdPeriods(), pause('2026-10-10', '2026-11-20'))
    expect(back.forecast.status).toBe('normal')
  })

  it('跨年、闰年的日期正确', () => {
    const diary = diaryOf(
      '2028-03-01',
      period('2028-02-01', '2028-02-04'),
      period('2028-02-29', null),
    )
    expect(diary.cycles[0]?.days).toBe(28)
    expect(diary.forecast.next?.toString()).toBe('2028-03-28')
  })
})

describe('某一天的记录', () => {
  it('新的在上，经期写第几天和经量', () => {
    const diary = diaryOf(
      '2026-12-10',
      ...prdPeriods(),
      make('flow', 'flow:2026-12-05', { date: '2026-12-05', flow: 2, pain: 1 }),
      make('mood', 'm', { at: '2026-12-05T19:40', mood: 4, note: '和朋友吃饭' }),
      make('symptom', 's', {
        at: '2026-12-05T20:00',
        tags: ['preset:backache'],
        discharge: 2,
        note: '',
      }),
      make('temp', 'temp:2026-12-05', { at: '2026-12-05T07:05', celsius: 36.4 }),
    )
    const rows = rowsOn(diary, parseDate('2026-12-05'), ['temp'])
    expect(rows.map((r) => [r.title, r.detail])).toEqual([
      ['腰酸、白带乳白', '症状'],
      ['不错', '和朋友吃饭'],
      ['经期第 2 天', '经量中，轻微痛经'],
    ])
  })
})
