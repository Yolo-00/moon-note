import { useEffect, useRef, type KeyboardEvent } from 'react'
import css from './PickSheet.module.css'

const ROW = 40

interface WheelProps {
  label: string
  unit: string
  count: number
  value: number
  onChange: (value: number) => void
}

/** 上下滚动选一个数；也能点、按上下键 */
export function Wheel({ label, unit, count, value, onChange }: WheelProps) {
  const box = useRef<HTMLDivElement>(null)
  const timer = useRef(0)

  useEffect(() => {
    const el = box.current
    // 正在滚动的那一格就是它时不用动
    if (el && Math.round(el.scrollTop / ROW) !== value) el.scrollTop = value * ROW
  }, [value])

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowUp: -1, ArrowDown: 1, PageUp: -10, PageDown: 10 }[event.key]
    if (step === undefined) return
    event.preventDefault()
    onChange((value + step + count) % count)
  }

  return (
    <div
      ref={box}
      role="spinbutton"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={count - 1}
      aria-valuenow={value}
      aria-valuetext={`${value} ${unit}`}
      className={css.wheel}
      onKeyDown={onKeyDown}
      onScroll={(event) => {
        const next = Math.round(event.currentTarget.scrollTop / ROW)
        clearTimeout(timer.current)
        // 停下来才算选好
        timer.current = window.setTimeout(() => {
          if (next !== value && next >= 0 && next < count) onChange(next)
        }, 80)
      }}
    >
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          data-on={i === value || undefined}
          className={css.tick}
          onClick={() => {
            onChange(i)
          }}
        >
          {String(i).padStart(2, '0')}
          {i === value && ` ${unit}`}
        </span>
      ))}
    </div>
  )
}
