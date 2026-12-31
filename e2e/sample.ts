import { parseDate } from '@internationalized/date'
import { itemsOf, make as makeAt, prdPeriods } from '../src/lib/testing'
import type { FieldsOf, Item, Items, Kind } from '../src/records/types'

/** 测试固定在这一刻，日期相关的结果才不会变 */
export const NOW = new Date('2026-12-10T21:30:00')
export const PASSWORD = 'yue-jian-2026'

/** 两天前写的，还不到提醒备份的时候 */
const WRITTEN = NOW.getTime() - 2 * 86_400_000
const make = <K extends Kind>(kind: K, id: string, fields: FieldsOf[K]) =>
  makeAt(kind, id, fields, WRITTEN, WRITTEN)

const TEMPS = [
  36.45, 36.42, 36.4, 36.38, 36.41, 36.36, 36.4, 36.35, 36.38, 36.42, 36.36, 36.34, 36.38, 36.3,
  36.52, 36.68, 36.74, 36.78, 36.75, 36.82, 36.8, 36.78, 36.84, 36.8, 36.76, 36.72, 36.62, 36.5,
]
const temp = (day: string, at: string, celsius: number) =>
  make('temp', `temp:${day}`, { at: `${day}T${at}`, celsius })
const sex = (at: string) => make('sex', `s-${at}`, { at, protection: ['condom'], note: '' })
const symptom = (at: string, tags: string[], note = '') =>
  make('symptom', `y-${at}`, {
    at,
    tags: tags.map((t) => `preset:${t}`),
    discharge: null,
    note,
  })
const weight = (day: string, kg: number) => make('weight', `w-${day}`, { at: `${day}T07:40`, kg })
const flow = (date: string, level: number, pain: number) =>
  make('flow', `flow:${date}`, { date, flow: level, pain })

/** 全是编的例子，没有真实记录 */
export const sample = (): Items =>
  itemsOf(
    ...prdPeriods().map((p) => ({ ...p, createdAt: WRITTEN, updatedAt: WRITTEN })),
    flow('2026-12-04', 2, 1),
    flow('2026-12-05', 3, 1),
    flow('2026-12-08', 1, 1),
    make('mood', 'm-1', { at: '2026-12-10T19:40', mood: 4, note: '晚上和朋友吃饭' }),
    make('note', 'n-1', { at: '2026-11-15T20:10', text: '和朋友去吃了火锅' }),
    symptom('2026-12-10T09:20', ['backache', 'fatigue']),
    symptom('2026-12-05T15:10', ['headache'], '喝了热水好一点'),
    symptom('2026-11-27T08:30', ['breast']),
    temp('2026-12-10', '07:05', 36.42),
    temp('2026-12-09', '07:02', 36.4),
    ...TEMPS.map((celsius, i) =>
      temp(parseDate('2026-11-06').add({ days: i }).toString(), '07:00', celsius),
    ),
    sex('2026-12-09T22:10'),
    sex('2026-12-02T23:05'),
    sex('2026-11-28T22:40'),
    sex('2026-11-21T21:50'),
    sex('2026-10-18T22:00'),
    weight('2026-07-02', 52.8),
    weight('2026-08-03', 52.9),
    weight('2026-09-02', 52.6),
    weight('2026-10-04', 52.4),
    weight('2026-11-03', 52.3),
    weight('2026-12-07', 52.1),
  )

export const setting = (id: string, value: unknown): Item =>
  make('setting', `setting:${id}`, { value })
