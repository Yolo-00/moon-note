/** 从轻到重选一档，可以不选 */
export interface LevelPickerProps {
  label: string
  names: readonly string[]
  /** 第几档，从 0 开始；没选时为 null */
  value: number | null
  onChange: (value: number | null) => void
}
