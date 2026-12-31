import { parseDate } from '@internationalized/date'
import { rangeText } from '../../lib/dates'
import { isLocalDate } from '../../lib/validate'
import { defineEntry } from '../define'

export const FLOW = ['少', '中', '多'] as const
export const PAIN = ['不痛', '轻微', '明显', '很痛'] as const

export default defineEntry({
  kind: 'period',
  name: '经期',
  icon: 'drop',
  warm: true,
  parse: ({ start, end, endEstimated, excluded }) => {
    if (!isLocalDate(start) || !(end === null || isLocalDate(end))) return undefined
    if (end !== null && end < start) return undefined
    if (typeof endEstimated !== 'boolean' || typeof excluded !== 'boolean') return undefined
    return { start, end, endEstimated, excluded }
  },
  // 重叠要和其他经期比，在 save.ts 里检查
  read: ({ start, end, endEstimated }) => {
    if (end !== null && end < start) return '结束日不能早于开始日。'
    return { start, end, endEstimated: end !== null && endEstimated, excluded: false }
  },
  fill: ({ start, end, endEstimated }) => ({ start, end, endEstimated }),
  describe: ({ start, end, endEstimated }) => ({
    title: rangeText(start, end),
    detail:
      end === null
        ? '经期，还没结束'
        : `经期，${parseDate(end).compare(parseDate(start)) + 1} 天${endEstimated ? '（估算）' : ''}`,
  }),
  words: () => ['经期'],
})
