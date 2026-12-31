import { parseDate } from '@internationalized/date'
import { describe, expect, it } from 'vitest'
import { buildCycleView, emptyView, moonPhase, type CycleInput } from './cycle-view'

/** PRD 里的例子：12 月 4 日开始，下次 1 月 1 日 */
const at = (today: string, extra: Partial<CycleInput> = {}) =>
  buildCycleView({
    today: parseDate(today),
    start: parseDate('2026-12-04'),
    cycleLength: 28,
    periodLength: 5,
    end: parseDate('2026-12-08'),
    ...extra,
  })

describe('首页图形的数据', () => {
  it('平常：第 7 天，还有 22 天', () => {
    const view = at('2026-12-10')
    expect(view.status).toBe('normal')
    expect(view.lines).toEqual({
      above: '距下次经期约',
      value: '22',
      unit: '天',
      below: '今天是周期第 7 天',
    })
    expect(view.alternate?.below).toBe('预计 1月1日 开始')
  })

  it('经期、易孕期和排卵日与 PRD 的例子一致', () => {
    const { cycle } = at('2026-12-10')
    const datesOf = (kind: string) => cycle.filter((d) => d.kind === kind).map((d) => d.lines.above)
    expect(cycle).toHaveLength(28)
    expect(datesOf('period')).toEqual(['12月4日', '12月5日', '12月6日', '12月7日', '12月8日'])
    expect(datesOf('ovulation')).toEqual(['12月18日'])
    expect(datesOf('fertile')).toEqual([
      '12月13日',
      '12月14日',
      '12月15日',
      '12月16日',
      '12月17日',
      '12月19日',
    ])
  })

  it('选中某天的文字', () => {
    expect(at('2026-12-10').cycle[14]?.lines).toEqual({
      above: '12月18日',
      value: '预计排卵',
      below: '8 天后，周期第 15 天',
    })
  })

  it.each([
    ['2026-12-06', '经期', '第 3 天', '12月8日 结束'],
    ['2026-12-13', '预计 5 天后排卵', '易孕期', '今天是周期第 10 天'],
    ['2026-12-17', '预计明天排卵', '易孕期', '今天是周期第 14 天'],
    ['2026-12-18', '预计今天排卵', '易孕期', '今天是周期第 15 天'],
    ['2026-12-19', '预计昨天排卵', '易孕期', '今天是周期第 16 天'],
    ['2027-01-01', '下次经期', '预计今天', '今天是周期第 29 天'],
  ])('%s', (today, above, value, below) => {
    expect(at(today).lines).toEqual({ above, value, below })
  })

  it('还没结束的经期：预计的部分用预测色，超过了就提醒没记结束', () => {
    const view = at('2026-12-06', { end: null })
    expect(view.lines).toMatchObject({ value: '第 3 天', below: '预计 12月8日 结束' })
    expect(view.cycle.slice(0, 6).map((d) => d.kind)).toEqual([
      'period',
      'period',
      'period',
      'predicted',
      'predicted',
      null,
    ])
    expect(at('2026-12-11', { end: null }).lines).toMatchObject({
      value: '第 8 天',
      below: '还没有记结束',
    })
  })

  it('推迟：过了预计日才算，之后不再给预测', () => {
    expect(at('2027-01-01').status).toBe('normal')
    const view = at('2027-01-04')
    expect(view.status).toBe('late')
    expect(view.lines).toMatchObject({ above: '比预计推迟', value: '3', unit: '天' })
    expect(view.nearby.some((d) => d.kind !== null)).toBe(false)
  })

  it('暂停预测：只标经期', () => {
    const view = at('2026-12-10', {
      paused: { above: '哺乳期', value: '预测已暂停', below: '记录照常保存' },
    })
    expect(view.lines).toEqual({ above: '哺乳期', value: '预测已暂停', below: '记录照常保存' })
    expect(view.alternate).toBeNull()
    expect(new Set(view.cycle.map((d) => d.kind))).toEqual(new Set(['period', null]))
  })

  it('前后各 7 天，今天在中间；跨到下个周期从第 1 天数', () => {
    const { nearby } = at('2026-12-28')
    expect(nearby).toHaveLength(15)
    expect(nearby[7]?.offset).toBe(0)
    expect(nearby[11]).toMatchObject({ offset: 4, cycleDay: 1, kind: 'predicted' })
    expect(nearby[11]?.lines).toEqual({
      above: '1月1日',
      value: '预计经期',
      below: '4 天后，周期第 1 天',
    })
  })

  it('开始日之前的日子不编造周期天数', () => {
    expect(at('2026-12-04').nearby[0]).toMatchObject({ cycleDay: null, kind: null })
    expect(at('2026-12-04').nearby[0]?.lines.below).toBe('7 天前')
  })

  it.each([21, 28, 35])('周期 %i 天', (cycleLength) => {
    const view = at('2026-12-10', { cycleLength })
    expect(view.cycle).toHaveLength(cycleLength)
    expect(view.cycle[cycleLength - 14]?.kind).toBe('ovulation')
  })

  it('没有记录时不给任何日期', () => {
    const view = emptyView({ above: '', value: '还没有记录', below: '' })
    expect(view).toMatchObject({ status: 'none', today: null, cycle: [], nearby: [] })
  })
})

describe('月亮', () => {
  const view = at('2026-12-10')

  it('第 1 天新月，排卵日全圆，最后一天又变回新月', () => {
    expect(moonPhase(1, view)).toEqual({ lit: 0, waxing: true })
    expect(moonPhase(8, view)).toEqual({ lit: 0.5, waxing: true })
    expect(moonPhase(15, view)).toEqual({ lit: 1, waxing: true })
    expect(moonPhase(28, view)).toEqual({ lit: 0, waxing: false })
  })

  it('超出周期或没有周期时是新月', () => {
    expect(moonPhase(32, view).lit).toBe(0)
    expect(moonPhase(null, view).lit).toBe(0)
  })
})
