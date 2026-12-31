import { isLocalDateTime, isObject } from '../../lib/validate'
import { defineRecordKind } from '../define'

const MAX_TEXT = 10_000

export interface NoteFields {
  at: string
  text: string
}

export default defineRecordKind<NoteFields>({
  kind: 'note',
  name: '随手记',
  parse: (raw) => {
    if (!isObject(raw)) return undefined
    const { at, text } = raw
    if (!isLocalDateTime(at)) return undefined
    if (typeof text !== 'string' || text.length > MAX_TEXT) return undefined
    return { at, text }
  },
})
