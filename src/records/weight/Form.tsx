import { BigNumberField } from '../../components/Field/Field'
import { TimeField } from '../../components/TimeField/TimeField'
import { parseNumber } from '../form'
import type { FormProps } from '../form-props'
import { listOf } from '../types'

const compare = (now: number | null, last: number | undefined) => {
  if (last === undefined) return '记两次以上就能看到变化'
  if (now === null) return `上次 ${last.toFixed(1)} kg`
  const change = Math.round((now - last) * 10) / 10
  if (change === 0) return '和上次一样'
  return `比上次${change > 0 ? '多' : '少'} ${Math.abs(change).toFixed(1)} kg`
}

export function WeightForm({ form, onChange, diary }: FormProps) {
  const last = listOf(diary.items, 'weight')
    .filter((w) => w.id !== form.id && w.at < form.at)
    .sort((a, b) => (a.at < b.at ? 1 : -1))[0]?.kg
  return (
    <>
      <BigNumberField
        label="体重"
        unit="kg"
        placeholder="0.0"
        hint={compare(parseNumber(form.number, 20, 300, 1), last)}
        value={form.number}
        onChange={(number) => {
          onChange({ number })
        }}
      />
      <TimeField
        label="时间"
        value={form.at}
        onChange={(at) => {
          onChange({ at })
        }}
      />
    </>
  )
}
