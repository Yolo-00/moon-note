import type { EntryKind } from '../../records/define'
import type { EntryId } from '../../records/types'

export interface AddMenuProps {
  /** 要显示的类型，隐藏的已经去掉 */
  kinds: readonly EntryKind<EntryId>[]
  onPick: (kind: EntryId) => void
  onClose: () => void
}
