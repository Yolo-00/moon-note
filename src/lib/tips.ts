import { TIP_IDS, type TipId } from '../settings/registry'
import { periodDays } from './cycles'
import type { Diary } from './diary'

/** 范围参考 FIGO 的正常月经参数，次数和时间窗是自己定的，见 docs/01-prd.md */
const MONTHS = 6
const VARIED_COUNT = 3
const VARIED_DAYS = 9
const SHORT = 24
const LONG = 38
const PERIOD_LONG = 8
const REPEAT = 2
const QUIET_MS = 30 * 86_400_000

export interface Tip {
  ids: TipId[]
  title: string
  text: string
}

export function tipOf(
  diary: Diary,
  dismissed: Partial<Record<TipId, number>>,
  now: number,
): Tip | null {
  if (diary.forecast.status === 'paused') return null
  const from = diary.today.subtract({ months: MONTHS })
  const days = diary.cycles
    .filter((c) => c.skip === null && c.start.compare(from) >= 0)
    .map((c) => c.days)
  const min = Math.min(...days)
  const max = Math.max(...days)
  const odd = days.filter((d) => d < SHORT || d > LONG).length
  const long = periodDays(diary.periods.filter((p) => p.start.compare(from) >= 0)).filter(
    (d) => d > PERIOD_LONG,
  )
  const found: Record<TipId, { title: string; fact: string } | null> = {
    varied:
      days.length >= VARIED_COUNT && max - min > VARIED_DAYS
        ? { title: '最近的周期长短差别较大', fact: `最短 ${min} 天，最长 ${max} 天。` }
        : null,
    length:
      odd >= REPEAT
        ? {
            title: '最近有几个周期偏短或偏长',
            fact: `近 6 个月有 ${odd} 个周期短于 ${SHORT} 天或长于 ${LONG} 天。`,
          }
        : null,
    long:
      long.length >= REPEAT
        ? {
            title: '最近的经期偏长',
            fact: `近 6 个月有 ${long.length} 次经期超过 ${PERIOD_LONG} 天。`,
          }
        : null,
  }
  const active = TIP_IDS.flatMap((id) => {
    const tip = found[id]
    return tip && now - (dismissed[id] ?? -Infinity) >= QUIET_MS ? [{ id, ...tip }] : []
  })
  const [first] = active
  if (!first) return null
  return {
    ids: active.map((t) => t.id),
    title: first.title,
    text: `${active.map((t) => t.fact).join('')}这很多时候和作息、压力有关。如果一直这样或者你有担心，可以带上汇总和医生聊聊。`,
  }
}
