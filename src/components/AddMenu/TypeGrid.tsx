import type { EntryKind } from '../../records/define'
import type { EntryId } from '../../records/types'
import { Disc } from '../Icon/Icon'
import css from './TypeGrid.module.css'

interface TypeGridProps {
  kinds: readonly EntryKind<EntryId>[]
  value: EntryId | null
  onPick: (kind: EntryId) => void
}

/** 表单上方的一排类型 */
export function TypeGrid({ kinds, value, onPick }: TypeGridProps) {
  return (
    <div role="group" aria-label="类型" className={css.grid}>
      {kinds.map((kind) => (
        <button
          key={kind.kind}
          type="button"
          aria-pressed={kind.kind === value}
          className={css.type}
          onClick={() => {
            onPick(kind.kind)
          }}
        >
          <Disc name={kind.icon} warm={kind.warm} />
          {kind.name}
        </button>
      ))}
    </div>
  )
}
