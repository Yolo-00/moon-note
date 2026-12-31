import { parseDate } from '@internationalized/date'
import { useState } from 'react'
import { currentDate, dateText, timeOf, weekdayText } from '../../lib/dates'
import { FieldButton } from '../Field/Field'
import { PickSheet } from '../PickSheet/PickSheet'

interface TimeFieldProps {
  label: string
  /** 2026-12-10T22:30 */
  value: string
  onChange: (value: string) => void
}

/** 选日期和时间，不能选未来的日子 */
export function TimeField({ label, value, onChange }: TimeFieldProps) {
  const [open, setOpen] = useState(false)
  const day = parseDate(value.slice(0, 10))
  const today = currentDate()
  return (
    <>
      <FieldButton
        label={label}
        value={`${dateText(day, today)} ${weekdayText(day)}`}
        aside={timeOf(value)}
        onPress={() => {
          setOpen(true)
        }}
      />
      {open && (
        <PickSheet
          title="选择时间"
          value={value}
          max={today}
          onClose={() => {
            setOpen(false)
          }}
          onDone={(next) => {
            onChange(next)
            setOpen(false)
          }}
        />
      )}
    </>
  )
}
