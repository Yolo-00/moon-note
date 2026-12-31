import { parseDate, type CalendarDate } from '@internationalized/date'
import { useCallback, useState } from 'react'
import { Button } from '../../components/Button/Button'
import { Calendar } from '../../components/Calendar/Calendar'
import { Card } from '../../components/Card/Card'
import { Hero } from '../../components/Hero/Hero'
import { Disc, Icon } from '../../components/Icon/Icon'
import { Note } from '../../components/Note/Note'
import { PageHead } from '../../components/PageHead/PageHead'
import { MonthSheet } from '../../components/PickSheet/PickSheet'
import { RecordRow } from '../../components/RecordRow/RecordRow'
import type { DayMark } from '../../lib/cycles'
import { dateText, weekdayText } from '../../lib/dates'
import { rowDay, rowsOn, rowTime, allRows, type Diary } from '../../lib/diary'
import { backupOverdue } from '../../lib/reminder'
import type { EntryId } from '../../records/types'
import { entries } from '../../records/registry'
import { hiddenKindsSetting } from '../../settings/registry'
import { useDiary, useSetting } from '../../state/hooks'
import { useVault } from '../../state/vault'
import css from './CalendarPage.module.css'

const QUICK: readonly EntryId[] = [
  'period',
  'sex',
  'mood',
  'temp',
  'symptom',
  'note',
  'weight',
  'test',
]
const LEGEND: readonly { kind: DayMark['kind']; name: string }[] = [
  { kind: 'period', name: '经期' },
  { kind: 'predicted', name: '预测经期' },
  { kind: 'fertile', name: '易孕期' },
  { kind: 'ovulation', name: '排卵日' },
]
/** 经期超过这么多天还没结束，多半是忘了记 */
const LONG_PERIOD = 10

export interface CalendarState {
  month: CalendarDate
  selected: CalendarDate
}

interface CalendarPageProps {
  state: CalendarState
  onState: (state: CalendarState) => void
  onAdd: (type: EntryId | null) => void
  onEdit: (id: string) => void
  onBackup: () => void
}

/** 日历里最早翻到哪个月：第一条记录那个月，至少往前一年 */
function earliestMonth(diary: Diary) {
  const yearAgo = diary.today.subtract({ months: 12 }).set({ day: 1 })
  const last = allRows(diary).reduce<string>((min, row) => {
    const day = rowDay(row, diary)
    return day !== '' && day < min ? day : min
  }, yearAgo.toString())
  return parseDate(last).set({ day: 1 })
}

export function CalendarPage(props: CalendarPageProps) {
  const { state, onState, onAdd, onEdit, onBackup } = props
  const { month, selected } = state
  const diary = useDiary()
  const { items, backupAt } = useVault()
  const hidden = useSetting(hiddenKindsSetting)
  const [choosing, setChoosing] = useState(false)
  const { today, marks, dots, positives, forecast } = diary

  const showMonth = (next: CalendarDate) => {
    onState({ ...state, month: next })
  }
  const info = useCallback(
    (day: CalendarDate) => {
      const iso = day.toString()
      return {
        mark: marks.get(iso) ?? null,
        dot: dots.has(iso),
        positive: positives.has(iso),
      }
    },
    [marks, dots, positives],
  )

  const prefix = month.toString().slice(0, 7)
  const kinds = new Set(
    [...marks].filter(([day]) => day.startsWith(prefix)).map(([, mark]) => mark.kind),
  )
  const hasPositive = [...positives].some((day) => day.startsWith(prefix))
  const rows = rowsOn(diary, selected, hidden)
  const isToday = selected.compare(today) === 0
  const noPeriod = forecast.status === 'none'

  const legend = (
    <div className={css.legend}>
      {LEGEND.filter((l) => kinds.has(l.kind)).map((l) => (
        <span key={l.kind}>
          <i className={css[l.kind]} />
          {l.name}
        </span>
      ))}
      {hasPositive && <span>+ 试纸阳性</span>}
    </div>
  )

  return (
    <>
      <PageHead
        title={
          <button
            type="button"
            className={css.month}
            onClick={() => {
              setChoosing(true)
            }}
          >
            {month.year}年{month.month}月<span className="hidden">，选择月份</span>
          </button>
        }
      >
        <div className={css.tools}>
          <Button
            variant="icon"
            aria-label="上个月"
            onPress={() => {
              showMonth(month.subtract({ months: 1 }))
            }}
          >
            <Icon name="left" />
          </Button>
          <Button
            variant="muted"
            onPress={() => {
              onState({ month: today.set({ day: 1 }), selected: today })
            }}
          >
            今天
          </Button>
          <Button
            variant="icon"
            aria-label="下个月"
            onPress={() => {
              showMonth(month.add({ months: 1 }))
            }}
          >
            <Icon name="right" />
          </Button>
        </div>
      </PageHead>
      <div className={css.layout}>
        <div className={css.hero}>
          <Reminder diary={diary} items={items} backupAt={backupAt} {...{ onBackup, onEdit }} />
          <Hero view={diary.view} />
        </div>
        <div className={css.calendar}>
          <Calendar
            month={month}
            onMonth={showMonth}
            selected={selected}
            onSelect={(day) => {
              onState({ month: day.set({ day: 1 }), selected: day })
            }}
            today={today}
            earliest={earliestMonth(diary)}
            info={info}
            legend={legend}
          />
          {forecast.usesDefault && forecast.status === 'normal' && (
            <p className={css.hint}>按默认 28 天估算，再记一次经期会更准</p>
          )}
        </div>
        <div className={css.quick}>
          {QUICK.filter((id) => !hidden.includes(id))
            .slice(0, 4)
            .map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onAdd(id)
                }}
              >
                <Disc name={entries[id].icon} warm={entries[id].warm} size={22} />
                {entries[id].name}
              </button>
            ))}
        </div>
        <div className={css.day}>
          <Card title={`${dateText(selected, today)} ${weekdayText(selected)}`}>
            {rows.map((row) => (
              <RecordRow
                key={row.key}
                row={row}
                time={rowTime(row)}
                onPress={() => {
                  onEdit(row.recordId)
                }}
              />
            ))}
            {rows.length === 0 && (
              <>
                <p className={css.empty}>{isToday ? '今天' : '这天'}还没有记录</p>
                {selected.compare(today) <= 0 && (
                  <Button
                    wide
                    onPress={() => {
                      onAdd(noPeriod ? 'period' : null)
                    }}
                  >
                    {noPeriod ? '记录经期开始' : '添加记录'}
                  </Button>
                )}
              </>
            )}
          </Card>
        </div>
      </div>
      {choosing && (
        <MonthSheet
          value={month}
          onClose={() => {
            setChoosing(false)
          }}
          onDone={(next) => {
            showMonth(next)
            setChoosing(false)
          }}
        />
      )}
    </>
  )
}

interface ReminderProps {
  diary: Diary
  items: Diary['items']
  backupAt: number | null
  onBackup: () => void
  onEdit: (id: string) => void
}

/** 图形上方的提醒，一次只显示一条 */
function Reminder({ diary, items, backupAt, onBackup, onEdit }: ReminderProps) {
  const [now] = useState(() => Date.now())
  const last = diary.periods.at(-1)
  const days = last?.end === null ? diary.today.compare(last.start) + 1 : 0
  if (last && days > LONG_PERIOD) {
    return (
      <Note
        action={{
          label: '去记',
          onPress: () => {
            onEdit(last.id)
          },
        }}
      >
        经期已经 {days} 天了，是不是忘记记结束了
      </Note>
    )
  }
  const overdue = backupOverdue(items, backupAt, now)
  if (overdue === null) return null
  return <Note action={{ label: '去备份', onPress: onBackup }}>已经 {overdue} 天没有备份了</Note>
}
