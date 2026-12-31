import { isDecimal, isLocalDateTime } from '../../lib/validate'
import { defineEntry } from '../define'
import { parseNumber } from '../form'

export default defineEntry({
  kind: 'temp',
  name: '体温',
  icon: 'thermometer',
  warm: false,
  parse: ({ at, celsius }) =>
    isLocalDateTime(at) && isDecimal(celsius, 34, 42, 2) ? { at, celsius } : undefined,
  read: ({ at, number }) => {
    const celsius = parseNumber(number, 34, 42, 2)
    return celsius === null ? '请填 34 到 42 之间的数，最多两位小数。' : { at, celsius }
  },
  fill: ({ at, celsius }) => ({ at, number: celsius.toFixed(2) }),
  describe: ({ celsius }) => ({ title: `${celsius.toFixed(2)} ℃`, detail: '基础体温' }),
  words: () => [],
})
