import { isIdList, isInt, isLocalDateTime, isText } from '../../lib/validate'
import { defineEntry, withNote } from '../define'
import { MAX_NOTE } from '../types'

export const DISCHARGE = ['干', '黏稠', '乳白', '蛋清状', '异常'] as const

/** 预设症状用固定编号，两台设备合并时才对得上 */
export const PRESET_SYMPTOMS = [
  { id: 'preset:headache', name: '头痛' },
  { id: 'preset:backache', name: '腰酸' },
  { id: 'preset:breast', name: '乳房胀痛' },
  { id: 'preset:bloating', name: '腹胀' },
  { id: 'preset:fatigue', name: '疲倦' },
  { id: 'preset:insomnia', name: '失眠' },
  { id: 'preset:acne', name: '长痘' },
  { id: 'preset:appetite', name: '食欲变化' },
  { id: 'preset:spotting', name: '点滴出血' },
] as const

export default defineEntry({
  kind: 'symptom',
  name: '症状',
  icon: 'symptom',
  warm: false,
  parse: ({ at, tags, discharge, note }) => {
    if (!isLocalDateTime(at) || !isText(note, MAX_NOTE) || !isIdList(tags, 200)) return undefined
    if (discharge !== null && !isInt(discharge, 0, 4)) return undefined
    return { at, tags, discharge, note }
  },
  read: ({ at, tags, discharge, note }) =>
    tags.length === 0 && discharge === null && note.trim() === ''
      ? '还没有选症状或白带。'
      : { at, tags, discharge, note: note.trim() },
  fill: ({ at, tags, discharge, note }) => ({ at, tags, discharge, note }),
  describe: ({ tags, discharge, note }, names) => {
    const parts = tags.map(names)
    if (discharge !== null) parts.push(`白带${DISCHARGE[discharge] ?? ''}`)
    return { title: parts.join('、') || '症状', detail: withNote('症状', note) }
  },
  words: ({ tags, discharge, note }, names) => [
    ...tags.map(names),
    discharge === null ? '' : `白带${DISCHARGE[discharge] ?? ''}`,
    note,
  ],
})
