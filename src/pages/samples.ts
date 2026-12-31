import { getLocalTimeZone, today as todayIn } from '@internationalized/date'
import { buildCycleView, emptyView, type CycleView } from '../lib/cycle-view'

/** 0.1 接上真实记录后删掉这个文件 */
const sampleAt = (cycleDay: number, extra: { cycleLength?: number; pausedNote?: string } = {}) => {
  const today = todayIn(getLocalTimeZone())
  return buildCycleView({
    today,
    start: today.subtract({ days: cycleDay - 1 }),
    cycleLength: 28,
    periodLength: 5,
    ...extra,
  })
}

export interface Sample {
  id: string
  label: string
  view: () => CycleView
}

export const normalSample: Sample = { id: 'normal', label: '平常', view: () => sampleAt(7) }

export const samples: readonly Sample[] = [
  normalSample,
  { id: 'period', label: '经期', view: () => sampleAt(3) },
  { id: 'fertile', label: '易孕期', view: () => sampleAt(14) },
  { id: 'late', label: '推迟', view: () => sampleAt(32) },
  {
    id: 'paused',
    label: '暂停预测',
    view: () => sampleAt(40, { pausedNote: '哺乳期' }),
  },
  {
    id: 'empty',
    label: '没有记录',
    view: () =>
      emptyView({ above: '欢迎使用', value: '还没有记录', below: '记下第一次经期，就能开始预测' }),
  },
]
