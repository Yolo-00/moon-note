import type { CalendarDate } from '@internationalized/date'
import type { ReactNode } from 'react'
import { average, periodDays } from '../../lib/cycles'
import { dateText, dateTextOf, dayOf, timeOf } from '../../lib/dates'
import type { Diary } from '../../lib/diary'
import { summaryOf, symptomCounts, worstPain } from '../../lib/stats'
import { MOOD } from '../../records/mood'
import { PAIN } from '../../records/period'
import { PROTECTION } from '../../records/sex'
import { DISCHARGE } from '../../records/symptom'
import { listOf } from '../../records/types'
import type { ReportChoice } from '../../settings/registry'
import css from './ReportPage.module.css'

const fullDate = (day: CalendarDate) => `${day.year}年${dateText(day)}`

interface TableProps {
  title: string
  head: readonly string[]
  rows: readonly { key: string; cells: readonly ReactNode[] }[]
}

function Table({ title, head, rows }: TableProps) {
  if (rows.length === 0) return null
  return (
    <>
      <h3>{title}</h3>
      <table>
        <thead>
          <tr>
            {head.map((name, i) => (
              <th key={name} className={i === 0 ? css.date : ''}>
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              {row.cells.map((cell, i) => (
                <td key={head[i]} className={css.words}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

/** 白底黑字，不随主题变；用系统打印就能存成 PDF */
export function Paper({ diary, choice }: { diary: Diary; choice: ReportChoice }) {
  const { items, today } = diary
  const from = today.subtract({ months: Number(choice.months) })
  const has = (part: ReportChoice['parts'][number]) => choice.parts.includes(part)
  const periods = diary.periods.filter((p) => p.start.compare(from) >= 0)
  const first = periods[0]?.start
  const recent = <K extends 'symptom' | 'temp' | 'weight' | 'sex' | 'mood' | 'note'>(kind: K) =>
    listOf(items, kind)
      .filter((r) => dayOf(r.at) >= from.toString())
      .sort((a, b) => (a.at < b.at ? -1 : 1))
  const when = (at: string) => `${dateTextOf(dayOf(at), today)} ${timeOf(at)}`
  const summary = summaryOf(diary, choice.months)
  const symptoms = symptomCounts(diary, from)
  const periodAverage = average(periodDays(periods))
  const discharge = DISCHARGE.map((name, i) => ({
    name,
    count: recent('symptom').filter((s) => s.discharge === i).length,
  })).filter((d) => d.count > 0)

  return (
    <article className={css.paper} aria-label="汇总预览">
      <h2>周期汇总</h2>
      <span className={css.muted}>
        {fullDate(has('period') && first ? first : from)} 至 {fullDate(today)}
      </span>
      {(has('period') || has('pain')) && (
        <Table
          title="经期"
          head={['开始', '经期', '周期', ...(has('pain') ? ['痛经'] : [])]}
          rows={periods.map((p) => {
            const cycle = diary.cycles.find((c) => c.periodId === p.id)
            const pain = worstPain(diary, p.start, p.end ?? today)
            return {
              key: p.id,
              cells: [
                dateText(p.start, today),
                p.end
                  ? `${p.end.compare(p.start) + 1} 天${p.endEstimated ? '（估算）' : ''}`
                  : '进行中',
                cycle ? `${cycle.days} 天${cycle.skip ? '（不计入平均）' : ''}` : '—',
                ...(has('pain') ? [pain === null ? '—' : (PAIN[pain] ?? '')] : []),
              ],
            }
          })}
        />
      )}
      {has('period') && (
        <>
          {summary.averageCycle !== null && (
            <p>
              平均周期 {summary.averageCycle.toFixed(1)} 天，最短 {summary.shortest} 天，最长{' '}
              {summary.longest} 天
            </p>
          )}
          {periodAverage !== null && <p>平均经期 {periodAverage.toFixed(1)} 天</p>}
          {periods.length === 0 && <p>这段时间没有经期记录</p>}
        </>
      )}
      {has('symptom') && symptoms.length > 0 && (
        <p>常见症状：{symptoms.map((s) => `${s.name} ${s.count} 次`).join('，')}</p>
      )}
      {has('symptom') && discharge.length > 0 && (
        <p>白带：{discharge.map((d) => `${d.name} ${d.count} 次`).join('，')}</p>
      )}
      {has('temp') && (
        <Table
          title="基础体温"
          head={['时间', '体温']}
          rows={recent('temp').map((t) => ({
            key: t.id,
            cells: [when(t.at), `${t.celsius.toFixed(2)} ℃`],
          }))}
        />
      )}
      {has('weight') && (
        <Table
          title="体重"
          head={['时间', '体重']}
          rows={recent('weight').map((w) => ({
            key: w.id,
            cells: [when(w.at), `${w.kg.toFixed(1)} kg`],
          }))}
        />
      )}
      {has('sex') && (
        <Table
          title="亲密"
          head={['时间', '避孕措施']}
          rows={recent('sex').map((s) => ({
            key: s.id,
            cells: [
              when(s.at),
              PROTECTION.filter((p) => s.protection.includes(p.id))
                .map((p) => p.name)
                .join('、') || '未填',
            ],
          }))}
        />
      )}
      {has('mood') && (
        <Table
          title="心情"
          head={['时间', '心情', '备注']}
          rows={recent('mood').map((m) => ({
            key: m.id,
            cells: [when(m.at), MOOD[m.mood - 1] ?? '', m.note],
          }))}
        />
      )}
      {has('note') && (
        <Table
          title="随手记"
          head={['时间', '内容']}
          rows={recent('note').map((n) => ({ key: n.id, cells: [when(n.at), n.text] }))}
        />
      )}
    </article>
  )
}
