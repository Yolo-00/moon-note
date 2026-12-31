import type { CalendarDate } from '@internationalized/date'
import {
  memo,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
import { DayGrid, Weekdays } from '../../components/Calendar/DayGrid'
import { useDayKeys, weeksIn } from '../../components/Calendar/days'
import type { CalendarProps } from '../../components/Calendar/types'
import { monthText } from '../../lib/dates'
import css from './Calendar.module.css'

const AHEAD = 6
const Month = memo(DayGrid)

/** 离开视野的月份先不画，几十个月也不卡 */
const NEAR = 2

/** 月份一个接一个往下滚，不分页 */
export default function ScrollCalendar(props: CalendarProps) {
  const { month, onMonth, selected, onSelect, today, earliest, info } = props
  const box = useRef<HTMLDivElement>(null)
  /** 滚动时自己报上去的月份，不用再滚回来 */
  const reported = useRef<string | null>(null)
  const timer = useRef(0)
  const onKeyDown = useDayKeys(box, selected, onSelect)
  const [shown, setShown] = useState(month)
  const from = month.compare(earliest) < 0 ? month : earliest
  const last = today.add({ months: AHEAD }).set({ day: 1 })
  const to = month.compare(last) > 0 ? month : last
  const fromText = from.toString()
  const toText = to.toString()

  const months = useMemo(() => {
    const list: CalendarDate[] = []
    for (let m = from; m.compare(to) <= 0; m = m.add({ months: 1 })) list.push(m)
    return list
    // 日期每次都是新对象，内容没变就不用重算
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromText, toText])

  const monthKey = month.toString()
  useLayoutEffect(() => {
    if (reported.current === monthKey) return
    reported.current = monthKey
    const target = box.current?.querySelector<HTMLElement>(`[data-month="${monthKey}"]`)
    if (box.current && target) box.current.scrollTop = target.offsetTop
  }, [monthKey, fromText])
  useEffect(
    () => () => {
      clearTimeout(timer.current)
    },
    [],
  )

  const onScroll = () => {
    clearTimeout(timer.current)
    const el = box.current
    if (!el) return
    const middle = el.scrollTop + el.clientHeight / 3
    const visible = [...el.querySelectorAll<HTMLElement>('[data-month]')].findLast(
      (m) => m.offsetTop <= middle,
    )
    const key = visible?.dataset.month
    const found = months.find((m) => m.toString() === key)
    if (!found) return
    if (found.compare(shown) !== 0) setShown(found)
    // 停下来才告诉页面，滚动时不用跟着重画
    timer.current = window.setTimeout(() => {
      if (key === undefined || key === reported.current) return
      reported.current = key
      onMonth(found)
    }, 120)
  }

  return (
    <div className={css.box}>
      <div role="grid" aria-hidden="true" className={css.weekdays}>
        <Weekdays />
      </div>
      <div ref={box} className={css.scroll} onScroll={onScroll} onKeyDown={onKeyDown}>
        {months.map((m) => {
          const far = Math.abs((m.year - shown.year) * 12 + m.month - shown.month) > NEAR
          return (
            <section
              key={m.toString()}
              data-month={m.toString()}
              data-far={far || undefined}
              data-other={m.compare(shown) !== 0 || undefined}
              className={css.month}
              style={{ '--weeks': weeksIn(m) } as CSSProperties} // 自定义属性
            >
              <h2>{monthText(m, today)}</h2>
              {!far && (
                <Month
                  month={m}
                  selected={selected}
                  onSelect={onSelect}
                  today={today}
                  info={info}
                  weekdays={false}
                />
              )}
            </section>
          )
        })}
      </div>
      {props.legend}
    </div>
  )
}
