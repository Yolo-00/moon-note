import type { KeyboardEvent, PointerEvent } from 'react'

export interface ScrubProps {
  label: string
  count: number
  index: number
  /** 读屏念的内容 */
  valueText: string
  onChange: (index: number) => void
  /** 手指位置对应第几个；x、y 是相对触摸区域的 0 到 1 */
  locate: (x: number, y: number) => number
  className: string
}

/** 盖在图形上的透明触摸区域：点、滑、左右键都能选一个 */
export function Scrub(props: ScrubProps) {
  const { label, count, index, valueText, onChange, locate, className } = props
  const last = count - 1
  const move = (next: number) => {
    onChange(Math.min(last, Math.max(0, next)))
  }

  const pick = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    move(locate((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height))
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const target = {
      ArrowLeft: index - 1,
      ArrowDown: index - 1,
      ArrowRight: index + 1,
      ArrowUp: index + 1,
      Home: 0,
      End: last,
    }[event.key]
    if (target === undefined) return
    event.preventDefault()
    move(target)
  }

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={count}
      aria-valuenow={index + 1}
      aria-valuetext={valueText}
      className={className}
      onKeyDown={onKeyDown}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        pick(event)
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) pick(event)
      }}
    />
  )
}
