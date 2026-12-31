import { parseDate } from '@internationalized/date'
import { useState } from 'react'
import { ChooseOptional } from '../../components/Choice/Choice'
import { levels } from '../../components/Choice/options'
import { FieldButton } from '../../components/Field/Field'
import { PickSheet } from '../../components/PickSheet/PickSheet'
import { LevelPicker } from '../../components/Pickers/Pickers'
import { currentDate, dateText, dateTextOf } from '../../lib/dates'
import { estimatedEnd } from '../backfill'
import css from '../form.module.css'
import type { EntryForm } from '../form'
import type { FormProps } from '../form-props'
import { withFlow } from '../save'
import { FLOW, PAIN } from '.'

const endText = (end: string | null, estimated: boolean) =>
  end === null ? '还没结束' : estimated ? '记不清' : dateTextOf(end)

/** 改了日期后，经量记在哪天要跟着落在经期里 */
const clamp = (form: EntryForm, today: string) => {
  const last = form.end ?? today
  const { flowDate: d, start } = form
  return d < start ? start : d > last ? (last < start ? start : last) : d
}

export function PeriodForm({ form, onChange, diary, notice }: FormProps) {
  const [picking, setPicking] = useState<'start' | 'end' | null>(null)
  const today = currentDate()
  const setDates = (patch: Partial<EntryForm>) => {
    const next = { ...form, ...patch }
    const flowDate = clamp(next, today.toString())
    const { flow, pain } =
      flowDate === form.flowDate ? form : withFlow({ ...next, flowDate }, diary.items)
    onChange({ ...patch, flowDate, flow, pain })
    setPicking(null)
  }
  const step = (days: number) => {
    const flowDate = parseDate(form.flowDate).add({ days }).toString()
    const { flow, pain } = withFlow({ ...form, flowDate }, diary.items)
    onChange({ flowDate, flow, pain })
  }
  return (
    <>
      <div className={css.label}>日期</div>
      <div className={css.dates}>
        <FieldButton
          label="开始"
          hideLabel
          value={dateText(parseDate(form.start), today)}
          onPress={() => {
            setPicking('start')
          }}
        />
        <FieldButton
          label="结束"
          hideLabel
          value={endText(form.end, form.endEstimated)}
          onPress={() => {
            setPicking('end')
          }}
        />
      </div>
      {notice}
      <LevelPicker
        label={`${dateTextOf(form.flowDate)}的经量`}
        names={FLOW}
        value={form.flow === null ? null : form.flow - 1}
        onChange={(level) => {
          onChange({ flow: level === null ? null : level + 1 })
        }}
      />
      <FlowDays form={form} last={form.end ?? today.toString()} onStep={step} />
      <ChooseOptional
        label={`${dateTextOf(form.flowDate)}的痛经程度`}
        options={levels(PAIN)}
        value={form.pain === null ? null : String(form.pain)}
        onChange={(id) => {
          onChange({ pain: id === null ? null : Number(id) })
        }}
      />
      {picking === 'start' && (
        <PickSheet
          title="开始日"
          value={form.start}
          max={today}
          onDone={(start) => {
            setDates({ start })
          }}
          onClose={() => {
            setPicking(null)
          }}
        />
      )}
      {picking === 'end' && (
        <PickSheet
          title="结束日"
          value={form.end ?? today.toString()}
          max={today}
          min={parseDate(form.start)}
          extras={[
            {
              label: '还没结束',
              onPress: () => {
                setDates({ end: null, endEstimated: false })
              },
            },
            {
              label: '记不清',
              onPress: () => {
                setDates({ end: estimatedEnd(form.start, today.toString()), endEstimated: true })
              },
            },
          ]}
          onDone={(end) => {
            setDates({ end, endEstimated: false })
          }}
          onClose={() => {
            setPicking(null)
          }}
        />
      )}
    </>
  )
}

/** 经期里换一天填经量，不用回日历重选 */
function FlowDays(props: { form: EntryForm; last: string; onStep: (days: number) => void }) {
  const { form, last, onStep } = props
  if (last <= form.start) return null
  return (
    <div className={css.dates}>
      <button
        type="button"
        className={css.step}
        disabled={form.flowDate <= form.start}
        onClick={() => {
          onStep(-1)
        }}
      >
        前一天的经量
      </button>
      <button
        type="button"
        className={css.step}
        disabled={form.flowDate >= last}
        onClick={() => {
          onStep(1)
        }}
      >
        后一天的经量
      </button>
    </div>
  )
}
