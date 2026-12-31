import { isIdList, isLocalDateTime, isText } from '../../lib/validate'
import { defineEntry, withNote } from '../define'
import { MAX_NOTE } from '../types'

export const PROTECTION = [
  { id: 'condom', name: '避孕套' },
  { id: 'pill', name: '避孕药' },
  { id: 'iud', name: '节育器' },
  { id: 'other', name: '其他' },
  { id: 'none', name: '无措施' },
] as const

const nameOf = (id: string) => PROTECTION.find((p) => p.id === id)?.name ?? '其他'

export default defineEntry({
  kind: 'sex',
  name: '亲密',
  icon: 'heart',
  warm: false,
  parse: ({ at, protection, note }) => {
    if (!isLocalDateTime(at) || !isText(note, MAX_NOTE)) return undefined
    if (!isIdList(protection, PROTECTION.length)) return undefined
    if (!protection.every((id) => PROTECTION.some((p) => p.id === id))) return undefined
    return { at, protection, note }
  },
  read: ({ at, protection, note }) => ({ at, protection, note: note.trim() }),
  fill: ({ at, protection, note }) => ({ at, protection, note }),
  describe: ({ protection, note }) => ({
    title: protection.map(nameOf).join('、') || '亲密',
    detail: withNote('亲密', note),
  }),
  words: ({ note }) => [note],
})
