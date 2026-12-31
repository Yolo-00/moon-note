import type { ReactNode } from 'react'

export interface Option<T extends string> {
  id: T
  label: ReactNode
}

/** 用下标当编号的选项，存的是数字 */
export const levels = (names: readonly string[], from = 0): Option<string>[] =>
  names.map((label, i) => ({ id: String(i + from), label }))
