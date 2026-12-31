import { parseDate } from '@internationalized/date'
import { useState } from 'react'
import { Button } from '../../components/Button/Button'
import { ListCard } from '../../components/Card/Card'
import { ChooseOne } from '../../components/Choice/Choice'
import { FieldButton } from '../../components/Field/Field'
import { Note } from '../../components/Note/Note'
import { PickSheet } from '../../components/PickSheet/PickSheet'
import type { PauseSpan } from '../../lib/cycles'
import { dateText } from '../../lib/dates'
import { endPause, removePause } from '../../lib/pause'
import { PAUSE_REASONS } from '../../records/registry'
import { newId } from '../../records/save'
import type { Item, Items } from '../../records/types'
import { useDiary } from '../../state/hooks'
import { saveProblem } from '../../state/problems'
import { showToast } from '../../state/toast'
import { commit } from '../../state/vault'
import css from './me.module.css'
import { SubPage } from './SubPage'

type Reason = (typeof PAUSE_REASONS)[number]['id']
const REASONS = PAUSE_REASONS.map(({ id, name }) => ({ id, label: name }))
const reasonName = (id: string) => PAUSE_REASONS.find((r) => r.id === id)?.name ?? ''

export function PausePage({ onBack }: { onBack: () => void }) {
  const { today, forecast, pauses } = useDiary()
  const [reason, setReason] = useState<Reason>('pregnancy')
  const [start, setStart] = useState(today.toString())
  const [end, setEnd] = useState<string | null>(null)
  const [picking, setPicking] = useState<'start' | 'end' | null>(null)
  const [problem, setProblem] = useState('')
  const { pause } = forecast
  const past = pauses.filter((p) => p.id !== pause?.id)
  const span = (p: PauseSpan) =>
    `${dateText(p.start, today)}${p.end ? ` 至 ${dateText(p.end, today)}` : ' 起'}`

  const write = async (build: (items: Items) => Item[], text: string) => {
    setProblem('')
    try {
      await commit(build)
      showToast(text)
    } catch (error) {
      setProblem(saveProblem(error))
    }
  }

  return (
    <SubPage title="暂停预测" onBack={onBack}>
      <div className={css.stack}>
        <p className={css.text}>
          怀孕、哺乳或使用激素类避孕时，预测没有参考意义。暂停后不显示预测，这段时间的周期也不计入平均。
        </p>
        {problem && <Note alert>{problem}</Note>}
        {pause ? (
          <>
            <ListCard>
              <div className={css.pastPause}>
                <span>正在暂停：{reasonName(pause.reason)}</span>
                <span className={css.backup}>{span(pause)}</span>
              </div>
            </ListCard>
            <Button
              wide
              onPress={() =>
                void write(
                  (items) => endPause(pause.id, items, Date.now(), today.toString()),
                  '预测已恢复',
                )
              }
            >
              恢复预测
            </Button>
          </>
        ) : (
          <>
            <div>
              <ChooseOne
                label="原因"
                look="chips"
                options={REASONS}
                value={reason}
                onChange={setReason}
              />
            </div>
            <div className={css.label}>时间</div>
            <FieldButton
              label="从"
              hideLabel
              value={dateText(parseDate(start), today)}
              onPress={() => {
                setPicking('start')
              }}
            />
            <FieldButton
              label="到"
              hideLabel
              value={end ? dateText(parseDate(end), today) : '一直到我恢复'}
              onPress={() => {
                setPicking('end')
              }}
            />
            <Button
              wide
              onPress={() =>
                void write(
                  () => [
                    {
                      id: newId(),
                      kind: 'pause',
                      createdAt: Date.now(),
                      updatedAt: Date.now(),
                      start,
                      end,
                      reason,
                    },
                  ],
                  end !== null && end < today.toString() ? '已记下这段时间' : '预测已暂停',
                )
              }
            >
              暂停预测
            </Button>
          </>
        )}
        <p className={css.hint}>记录和统计照常使用</p>
        {past.length > 0 && (
          <>
            <div className={css.label}>以前的暂停</div>
            <ListCard>
              {past.map((p) => (
                <div key={p.id} className={css.pastPause}>
                  <span>
                    {reasonName(p.reason)}
                    <div className={css.backup}>{span(p)}</div>
                  </span>
                  <Button
                    variant="muted"
                    aria-label={`删除 ${span(p)} 的暂停`}
                    onPress={() =>
                      void write((items) => removePause(p.id, items, Date.now()), '已删除')
                    }
                  >
                    删除
                  </Button>
                </div>
              ))}
            </ListCard>
          </>
        )}
      </div>
      {picking === 'start' && (
        <PickSheet
          title="从哪天开始"
          value={start}
          max={today}
          onClose={() => {
            setPicking(null)
          }}
          onDone={(day) => {
            setStart(day)
            if (end !== null && end < day) setEnd(null)
            setPicking(null)
          }}
        />
      )}
      {picking === 'end' && (
        <PickSheet
          title="到哪天结束"
          value={end ?? today.toString()}
          min={parseDate(start)}
          extras={[
            {
              label: '一直到我恢复',
              onPress: () => {
                setEnd(null)
                setPicking(null)
              },
            },
          ]}
          onClose={() => {
            setPicking(null)
          }}
          onDone={(day) => {
            setEnd(day)
            setPicking(null)
          }}
        />
      )}
    </SubPage>
  )
}
