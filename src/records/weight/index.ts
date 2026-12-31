import { isDecimal, isLocalDateTime } from '../../lib/validate'
import { defineEntry } from '../define'
import { parseNumber } from '../form'

export default defineEntry({
  kind: 'weight',
  name: '体重',
  icon: 'scale',
  warm: true,
  parse: ({ at, kg }) =>
    isLocalDateTime(at) && isDecimal(kg, 20, 300, 1) ? { at, kg } : undefined,
  read: ({ at, number }) => {
    const kg = parseNumber(number, 20, 300, 1)
    return kg === null ? '请填 20 到 300 之间的数，最多一位小数。' : { at, kg }
  },
  fill: ({ at, kg }) => ({ at, number: kg.toFixed(1) }),
  describe: ({ kg }) => ({ title: `${kg.toFixed(1)} kg`, detail: '体重' }),
  words: () => [],
})
