import type { Row } from '../../lib/diary'
import { entries } from '../../records/registry'
import { Disc } from '../Icon/Icon'
import css from './RecordRow.module.css'

interface RecordRowProps {
  row: Row
  time: string
  onPress: () => void
}

/** 列表里的一条记录，点了去修改 */
export function RecordRow({ row, time, onPress }: RecordRowProps) {
  const { icon, warm } = entries[row.type]
  return (
    <button type="button" className={css.row} onClick={onPress}>
      <Disc name={icon} warm={warm} />
      <span className={css.text}>
        <span className={css.title}>{row.title}</span>
        <span className={css.detail}>{row.detail}</span>
      </span>
      <span className={css.time}>{time}</span>
    </button>
  )
}
