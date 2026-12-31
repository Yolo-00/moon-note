export interface BarItem {
  id: string
  /** 开始日，如 6月17日 */
  label: string
  /** 窄的地方用，如 6/17 */
  short: string
  days: number
  /** 不计入平均的要变淡并写明 */
  counted: boolean
}

export interface BarsProps {
  items: readonly BarItem[]
  onPick: (id: string) => void
}
