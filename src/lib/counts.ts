import { isLive, type Items } from '../records/types'
import { isUserRecord } from './merge'

/** 现在有多少条记录，不算症状名、暂停和设置 */
export const recordCount = (items: Items) =>
  [...items.values()].filter((item) => isLive(item) && isUserRecord(item)).length
