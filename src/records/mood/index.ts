import { isInt, isLocalDateTime, isText } from '../../lib/validate'
import { defineEntry } from '../define'
import { MAX_NOTE } from '../types'

/** 存 1 到 5，1 是很差 */
export const MOOD = ['很差', '低落', '一般', '不错', '很好'] as const

export default defineEntry({
  kind: 'mood',
  name: '心情',
  icon: 'smile',
  warm: true,
  parse: ({ at, mood, note }) =>
    isLocalDateTime(at) && isInt(mood, 1, 5) && isText(note, MAX_NOTE)
      ? { at, mood, note }
      : undefined,
  read: ({ at, mood, note }) =>
    mood === null ? '还没有选心情。' : { at, mood, note: note.trim() },
  fill: ({ at, mood, note }) => ({ at, mood, note }),
  describe: ({ mood, note }) => ({ title: MOOD[mood - 1] ?? '', detail: note || '心情' }),
  words: ({ note }) => [note],
})
