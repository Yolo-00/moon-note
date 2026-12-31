import { isLocalDateTime, isText } from '../../lib/validate'
import { defineEntry } from '../define'
import { MAX_TEXT } from '../types'

export default defineEntry({
  kind: 'note',
  name: '随手记',
  icon: 'note',
  warm: false,
  parse: ({ at, text }) =>
    isLocalDateTime(at) && isText(text, MAX_TEXT) ? { at, text } : undefined,
  read: ({ at, text }) => (text.trim() === '' ? '还没有写内容。' : { at, text: text.trim() }),
  fill: ({ at, text }) => ({ at, text }),
  describe: ({ text }) => ({ title: text, detail: '随手记' }),
  words: ({ text }) => [text],
})
