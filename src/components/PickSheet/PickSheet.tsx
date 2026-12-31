import { parseDate, type CalendarDate } from '@internationalized/date'
import { useState } from 'react'
import {
  Calendar,
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeaderCell,
  CalendarHeading,
} from 'react-aria-components'
import { Button } from '../Button/Button'
import { Icon } from '../Icon/Icon'
import { Sheet } from '../Sheet/Sheet'
import css from './PickSheet.module.css'
import { Wheel } from './Wheel'

interface PickSheetProps {
  title: string
  /** 2026-12-10 或 2026-12-10T22:30；带时间的才显示时和分 */
  value: string
  max?: CalendarDate
  min?: CalendarDate
  /** 日期以外的选择，比如“记不清” */
  extras?: readonly { label: string; onPress: () => void }[]
  onDone: (value: string) => void
  onClose: () => void
}

/** 选日期，或日期加时间 */
export function PickSheet({ title, value, max, min, extras, onDone, onClose }: PickSheetProps) {
  const timed = value.includes('T')
  const [day, setDay] = useState(() => parseDate(value.slice(0, 10)))
  const [hour, setHour] = useState(Number(value.slice(11, 13)))
  const [minute, setMinute] = useState(Number(value.slice(14, 16)))
  const pad = (n: number) => String(n).padStart(2, '0')

  return (
    <Sheet
      title={title}
      onClose={onClose}
      footer={
        <Button
          wide
          onPress={() => {
            onDone(timed ? `${day.toString()}T${pad(hour)}:${pad(minute)}` : day.toString())
          }}
        >
          选好了
        </Button>
      }
    >
      <Calendar
        aria-label={title}
        value={day}
        onChange={(next) => {
          setDay(next)
        }}
        firstDayOfWeek="mon"
        {...(max ? { maxValue: max } : {})}
        {...(min ? { minValue: min } : {})}
      >
        <div className={css.head}>
          <Button slot="previous" variant="icon" aria-label="上个月">
            <Icon name="left" />
          </Button>
          <CalendarHeading />
          <Button slot="next" variant="icon" aria-label="下个月">
            <Icon name="right" />
          </Button>
        </div>
        <CalendarGrid className={css.grid ?? ''}>
          <CalendarGridHeader>
            {(name) => <CalendarHeaderCell>{name}</CalendarHeaderCell>}
          </CalendarGridHeader>
          <CalendarGridBody>
            {(date) => <CalendarCell date={date} className={css.day ?? ''} />}
          </CalendarGridBody>
        </CalendarGrid>
      </Calendar>
      {extras && (
        <div className={css.extras}>
          {extras.map((extra) => (
            <Button key={extra.label} variant="soft" wide onPress={extra.onPress}>
              {extra.label}
            </Button>
          ))}
        </div>
      )}
      {timed && (
        <>
          <div className={css.label}>时间</div>
          <div className={css.wheels}>
            <Wheel label="时" unit="时" count={24} value={hour} onChange={setHour} />
            <Wheel label="分" unit="分" count={60} value={minute} onChange={setMinute} />
          </div>
        </>
      )}
    </Sheet>
  )
}

interface MonthSheetProps {
  value: CalendarDate
  onDone: (month: CalendarDate) => void
  onClose: () => void
}

/** 直接选年月 */
export function MonthSheet({ value, onDone, onClose }: MonthSheetProps) {
  const [year, setYear] = useState(value.year)
  const step = (by: number) => () => {
    setYear(year + by)
  }
  return (
    <Sheet title="选择月份" onClose={onClose}>
      <div className={css.head}>
        <Button variant="icon" aria-label="上一年" onPress={step(-1)}>
          <Icon name="left" />
        </Button>
        <h2 aria-live="polite">{year}年</h2>
        <Button variant="icon" aria-label="下一年" onPress={step(1)}>
          <Icon name="right" />
        </Button>
      </div>
      <div className={css.months}>
        {Array.from({ length: 12 }, (_, i) => (
          <Button
            key={i}
            variant={year === value.year && i + 1 === value.month ? 'primary' : 'soft'}
            onPress={() => {
              onDone(value.set({ year, month: i + 1, day: 1 }))
            }}
          >
            {i + 1}月
          </Button>
        ))}
      </div>
    </Sheet>
  )
}
