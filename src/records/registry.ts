import type { RecordKind } from './define'
import note from './note'

/** 全部记录类型；其余七种随 0.1 登记进来 */
export const recordKinds: readonly RecordKind<unknown>[] = [note]
