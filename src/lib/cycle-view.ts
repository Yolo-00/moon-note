import type { CalendarDate } from '@internationalized/date'
import { dateText } from './dates'

export type DayKind = 'period' | 'predicted' | 'fertile' | 'ovulation' | null

/** 图形上的三行字 */
export interface Lines {
  above: string
  value: string
  /** 有单位表示 value 是数字 */
  unit?: string
  below: string
}

export interface CycleDay {
  /** 与今天相差几天，今天是 0 */
  offset: number
  /** 周期第几天；不在已知的周期里时为 null */
  cycleDay: number | null
  kind: DayKind
  /** 选中这一天时显示的字；今天用 view.lines */
  lines: Lines
}

export interface CycleView {
  /** none：没有周期信息，包括没有记录和锁定页 */
  status: 'normal' | 'late' | 'paused' | 'none'
  lines: Lines
  /** 换一种说法，给点一下切换的图形用 */
  alternate: Lines | null
  cycleLength: number
  /** 今天是周期第几天；没有记录时为 null */
  today: number | null
  ovulationDay: number
  /** 当前周期的每一天，下标 0 是第 1 天 */
  cycle: CycleDay[]
  /** 前后各 7 天，共 15 天，下标 7 是今天 */
  nearby: CycleDay[]
}

export const DEFAULT_CYCLE_DAYS = 28
export const LUTEAL_DAYS = 14
export const FERTILE_BEFORE = 5
export const FERTILE_AFTER = 1
const NEARBY = 7

export const KIND_TEXT: Record<Exclude<DayKind, null>, string> = {
  period: '经期',
  predicted: '预计经期',
  fertile: '易孕期',
  ovulation: '预计排卵',
}

const relativeText = (offset: number) => {
  if (offset === 0) return '今天'
  return offset > 0 ? `${offset} 天后` : `${-offset} 天前`
}

export interface CycleInput {
  today: CalendarDate
  /** 最近一次经期开始日 */
  start: CalendarDate
  cycleLength: number
  periodLength: number
  /** 这次经期的结束日；还没结束时为 null */
  end: CalendarDate | null
  /** 不预测时显示的字，比如暂停中 */
  paused?: Lines
}

/** 没有周期信息时的样子，文字由页面给 */
export const emptyView = (lines: Lines): CycleView => ({
  status: 'none',
  lines,
  alternate: null,
  cycleLength: DEFAULT_CYCLE_DAYS,
  today: null,
  ovulationDay: DEFAULT_CYCLE_DAYS - LUTEAL_DAYS + 1,
  cycle: [],
  nearby: [],
})

export function buildCycleView(input: CycleInput): CycleView {
  const { today, start, cycleLength, end } = input
  const todayDay = today.compare(start) + 1
  const ovulationDay = cycleLength - LUTEAL_DAYS + 1
  const paused = input.paused !== undefined
  // 记了结束日就按实际的，没记就按平均的估
  const periodLength = end ? end.compare(start) + 1 : input.periodLength
  // 没结束的经期一直算到今天
  const bleeding = end ? periodLength : Math.max(1, todayDay)
  const lateDays = paused ? 0 : Math.max(0, todayDay - cycleLength - 1)
  const status = paused ? 'paused' : lateDays > 0 ? 'late' : 'normal'

  const kindOf = (day: number): DayKind => {
    if (day >= 1 && day <= bleeding) return 'period'
    if (day >= 1 && day <= periodLength && !paused) return 'predicted'
    // 暂停和推迟时，后面的日子没有可信的预测
    if (paused) return null
    if (day === ovulationDay) return 'ovulation'
    if (day >= ovulationDay - FERTILE_BEFORE && day <= ovulationDay + FERTILE_AFTER) {
      return 'fertile'
    }
    if (status === 'late') return null
    return day > cycleLength && day <= cycleLength + input.periodLength ? 'predicted' : null
  }

  const dayAt = (day: number): CycleDay => {
    const offset = day - todayDay
    const kind = kindOf(day)
    // 预计的下一个周期从第 1 天重新数
    const cycleDay =
      day < 1 ? null : status === 'normal' && day > cycleLength ? day - cycleLength : day
    const relative = relativeText(offset)
    return {
      offset,
      cycleDay,
      kind,
      lines: {
        above: dateText(today.add({ days: offset })),
        value: kind ? KIND_TEXT[kind] : '平常日子',
        below: cycleDay === null ? relative : `${relative}，周期第 ${cycleDay} 天`,
      },
    }
  }

  const next = start.add({ days: cycleLength })
  const daysLeft = next.compare(today)
  const cycleText = `今天是周期第 ${todayDay} 天`

  const periodEndText = () => {
    const last = start.add({ days: periodLength - 1 })
    if (end) return `${dateText(last)} 结束`
    return todayDay > periodLength ? '还没有记结束' : `预计 ${dateText(last)} 结束`
  }

  const lines = (): Lines => {
    if (input.paused) return input.paused
    if (status === 'late') {
      return { above: '比预计推迟', value: String(lateDays), unit: '天', below: cycleText }
    }
    if (daysLeft === 0) return { above: '下次经期', value: '预计今天', below: cycleText }
    const kind = kindOf(todayDay)
    if (kind === 'period') {
      return {
        above: '经期',
        value: `第 ${todayDay} 天`,
        below: periodEndText(),
      }
    }
    if (kind === 'fertile' || kind === 'ovulation') {
      const until = ovulationDay - todayDay
      const when =
        until === 0 ? '今天' : until === 1 ? '明天' : until === -1 ? '昨天' : relativeText(until)
      return {
        above: `预计${until === 0 || Math.abs(until) === 1 ? '' : ' '}${when}排卵`,
        value: '易孕期',
        below: cycleText,
      }
    }
    return { above: '距下次经期约', value: String(daysLeft), unit: '天', below: cycleText }
  }

  return {
    status,
    lines: lines(),
    alternate: paused
      ? null
      : {
          above: '今天是周期第',
          value: String(todayDay),
          unit: '天',
          below: `${status === 'late' ? '原本预计' : '预计'} ${dateText(next)} 开始`,
        },
    cycleLength,
    today: todayDay,
    ovulationDay,
    cycle: Array.from({ length: cycleLength }, (_, i) => dayAt(i + 1)),
    nearby: Array.from({ length: NEARBY * 2 + 1 }, (_, i) => dayAt(todayDay - NEARBY + i)),
  }
}

/**
 * 月亮有多圆：0 是新月，1 是满月。表示周期进度，不是真实月相。
 * waxing 为 true 时亮的一边在右边。
 */
export function moonPhase(day: number | null, view: CycleView): { lit: number; waxing: boolean } {
  if (day === null || day < 1 || day > view.cycleLength) return { lit: 0, waxing: true }
  const { ovulationDay, cycleLength } = view
  if (day <= ovulationDay) {
    return { lit: ovulationDay === 1 ? 1 : (day - 1) / (ovulationDay - 1), waxing: true }
  }
  return { lit: (cycleLength - day) / (cycleLength - ovulationDay), waxing: false }
}
