import { isInt, isLocalDateTime } from '../../lib/validate'
import { defineEntry } from '../define'

export const TEST_RESULT = ['阴性', '弱阳', '阳性', '强阳'] as const

/** 从这一档起，日历上标“+” */
export const POSITIVE_FROM = 2

export default defineEntry({
  kind: 'test',
  name: '试纸',
  icon: 'strip',
  warm: false,
  parse: ({ at, result }) =>
    isLocalDateTime(at) && isInt(result, 0, 3) ? { at, result } : undefined,
  read: ({ at, result }) => (result === null ? '还没有选结果。' : { at, result }),
  fill: ({ at, result }) => ({ at, result }),
  describe: ({ result }) => ({ title: TEST_RESULT[result] ?? '', detail: '排卵试纸' }),
  words: () => [],
})
