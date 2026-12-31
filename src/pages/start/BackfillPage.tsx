import { parseDate } from '@internationalized/date'
import { useState } from 'react'
import { Button } from '../../components/Button/Button'
import { ListCard } from '../../components/Card/Card'
import { Note } from '../../components/Note/Note'
import { PickSheet } from '../../components/PickSheet/PickSheet'
import { currentDate, currentTime, dateTextOf } from '../../lib/dates'
import { buildBackfill, type BackfillRow } from '../../records/backfill'
import { saveProblem } from '../../state/problems'
import { commit, getVault } from '../../state/vault'
import css from './start.module.css'

const NAMES = ['最近一次', '上一次', '再上一次']
const EMPTY: BackfillRow = { start: null, end: null, forgot: true }
const MAX_ROWS = 12

/** 设好密码后补录最近几次经期，可以跳过 */
export function BackfillPage({ onDone }: { onDone: () => void }) {
  const [rows, setRows] = useState<BackfillRow[]>([EMPTY, EMPTY, EMPTY])
  const [picking, setPicking] = useState<{ index: number; end: boolean } | null>(null)
  const [problem, setProblem] = useState('')
  const today = currentDate()
  const row = picking ? rows[picking.index] : undefined
  const nameOf = (i: number) => NAMES[i] ?? `往前第 ${i + 1} 次`

  const change = (patch: Partial<BackfillRow>) => {
    setRows(rows.map((r, i) => (i === picking?.index ? { ...r, ...patch } : r)))
    setPicking(null)
    setProblem('')
  }
  const save = async () => {
    const result = buildBackfill(rows, getVault().items, Date.now(), currentTime())
    if (!result.ok) {
      setProblem(result.message)
      return
    }
    try {
      if (result.changes.length > 0) await commit(() => result.changes)
      onDone()
    } catch (error) {
      setProblem(saveProblem(error))
    }
  }

  return (
    <main className={`${css.page} ${css.top} ${css.wide}`}>
      <h1>还记得最近几次经期吗</h1>
      <p className={css.intro}>填两次以上就能马上预测。记不清结束日可以空着，会按 5 天算。</p>
      <div className={css.stack}>
        <ListCard>
          {rows.map(({ start, end, forgot }, index) => (
            <div key={index} className={css.row}>
              <span>{nameOf(index)}</span>
              <button
                type="button"
                className={start === null ? css.unset : ''}
                aria-label={`${nameOf(index)}的开始日`}
                aria-description={start === null ? '还没选' : dateTextOf(start, today)}
                onClick={() => {
                  setPicking({ index, end: false })
                }}
              >
                {start === null ? '选开始日' : dateTextOf(start, today)}
              </button>
              <span className={css.to}>至</span>
              <button
                type="button"
                className={end === null || forgot ? css.unset : ''}
                aria-label={`${nameOf(index)}的结束日`}
                disabled={start === null}
                onClick={() => {
                  setPicking({ index, end: true })
                }}
              >
                {forgot ? '记不清' : end === null ? '没结束' : dateTextOf(end, today)}
              </button>
            </div>
          ))}
        </ListCard>
        {rows.length < MAX_ROWS && (
          <Button
            variant="tinted"
            wide
            onPress={() => {
              setRows([...rows, EMPTY])
            }}
          >
            ＋ 再加一次
          </Button>
        )}
        {problem && <Note alert>{problem}</Note>}
        <Button wide onPress={() => void save()}>
          完成
        </Button>
        <Button variant="muted" onPress={onDone}>
          跳过，以后再填
        </Button>
      </div>
      {picking && row && !picking.end && (
        <PickSheet
          title={`${nameOf(picking.index)}，哪天开始`}
          value={row.start ?? today.subtract({ days: picking.index * 28 }).toString()}
          max={today}
          {...(row.start === null
            ? {}
            : {
                extras: [
                  {
                    label: '不填这次',
                    onPress: () => {
                      change(EMPTY)
                    },
                  },
                ],
              })}
          onDone={(start) => {
            const wrong = row.end !== null && row.end < start
            change({ start, ...(wrong ? { end: null, forgot: true } : {}) })
          }}
          onClose={() => {
            setPicking(null)
          }}
        />
      )}
      {picking?.end && row?.start != null && (
        <PickSheet
          title={`${nameOf(picking.index)}，哪天结束`}
          value={row.end ?? row.start}
          min={parseDate(row.start)}
          max={today}
          extras={[
            {
              label: '记不清',
              onPress: () => {
                change({ end: null, forgot: true })
              },
            },
            ...(picking.index === 0
              ? [
                  {
                    label: '还没结束',
                    onPress: () => {
                      change({ end: null, forgot: false })
                    },
                  },
                ]
              : []),
          ]}
          onDone={(end) => {
            change({ end, forgot: false })
          }}
          onClose={() => {
            setPicking(null)
          }}
        />
      )}
    </main>
  )
}
