import type { CalendarDate } from '@internationalized/date'
import { useState, type ReactNode } from 'react'
import { Button } from '../../components/Button/Button'
import { Card, InfoRow } from '../../components/Card/Card'
import { Bars, Ranks } from '../../components/Charts/Bars'
import { LineChart } from '../../components/Charts/LineChart'
import { MonthBars } from '../../components/Charts/MonthBars'
import { ChooseOne } from '../../components/Choice/Choice'
import { PlainHero } from '../../components/Hero/Hero'
import { Icon } from '../../components/Icon/Icon'
import { PageHead } from '../../components/PageHead/PageHead'
import { dateText } from '../../lib/dates'
import type { Diary } from '../../lib/diary'
import {
  rangeStart,
  sexByMonth,
  summaryOf,
  symptomCounts,
  tempSpans,
  weightPoints,
  type Point,
} from '../../lib/stats'
import { tipOf } from '../../lib/tips'
import { entries } from '../../records/registry'
import { listOf, type EntryId } from '../../records/types'
import {
  dismissedTipsSetting,
  hiddenKindsSetting,
  RANGES,
  statsRangeSetting,
  type Range,
} from '../../settings/registry'
import { saveSetting, useDiary, useSetting } from '../../state/hooks'
import { SAVE_FAILED } from '../../state/problems'
import { showToast } from '../../state/toast'
import { CycleSheet } from './CycleSheet'
import css from './StatsPage.module.css'

const warnSave = () => {
  showToast(SAVE_FAILED)
}

export function StatsPage({ onReport }: { onReport: () => void }) {
  const diary = useDiary()
  const range = useSetting(statsRangeSetting)
  const hidden = useSetting(hiddenKindsSetting)
  const [cycleId, setCycleId] = useState<string | null>(null)
  const enough = diary.cycles.length > 0
  const shown = (id: EntryId) => !hidden.includes(id)
  const cycle = diary.cycles.find((c) => c.periodId === cycleId)

  return (
    <>
      <PageHead title="统计" />
      <div className={css.page}>
        {enough ? (
          <>
            <ChooseOne
              label="时间范围"
              hideLabel
              options={RANGES}
              value={range}
              onChange={(next) => {
                saveSetting(statsRangeSetting, next).catch(warnSave)
              }}
            />
            <TipCard diary={diary} onReport={onReport} />
            <Tiles diary={diary} range={range} />
          </>
        ) : (
          <>
            <div className={css.hero}>
              <PlainHero
                title={diary.periods.length === 0 ? '先记两次经期' : '再记一次经期'}
                text="就能看到你的周期规律"
              />
            </div>
            <Available diary={diary} shown={shown} />
          </>
        )}
        <div className={css.charts}>
          {enough && (
            <Card title="周期长短" hint="每次经期开始到下次开始的天数，点一条可看详情">
              <CycleBars diary={diary} range={range} onPick={setCycleId} />
            </Card>
          )}
          {shown('temp') && <TempCard key={range} diary={diary} range={enough ? range : 'all'} />}
          {shown('weight') && (
            <WeightCard key={`w${range}`} diary={diary} range={enough ? range : 'all'} />
          )}
          {shown('sex') && <SexCard diary={diary} range={enough ? range : 'all'} />}
          {shown('symptom') && <SymptomCard diary={diary} range={enough ? range : 'all'} />}
        </div>
      </div>
      {cycle && (
        <CycleSheet
          cycle={cycle}
          onClose={() => {
            setCycleId(null)
          }}
        />
      )}
    </>
  )
}

interface PartProps {
  diary: Diary
  range: Range
}

const Days = ({ value }: { value: ReactNode }) => (
  <>
    {value}
    <i>天</i>
  </>
)

function Tiles({ diary, range }: PartProps) {
  const { averageCycle, averagePeriod, shortest, longest } = summaryOf(diary, range)
  const { next, status } = diary.forecast
  const tiles: [string, ReactNode][] = [
    ['平均周期', averageCycle === null ? '—' : <Days value={averageCycle.toFixed(1)} />],
    ['平均经期', averagePeriod === null ? '—' : <Days value={averagePeriod.toFixed(1)} />],
    ['最短 / 最长', shortest === null ? '—' : <Days value={`${shortest} / ${longest ?? ''}`} />],
    ['下次经期约', next ? dateText(next) : status === 'paused' ? '已暂停' : '—'],
  ]
  return (
    <div className={css.tiles}>
      {tiles.map(([name, value]) => (
        <div key={name} className={css.tile}>
          <span>{name}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  )
}

function TipCard({ diary, onReport }: { diary: Diary; onReport: () => void }) {
  const dismissed = useSetting(dismissedTipsSetting)
  const [now] = useState(() => Date.now())
  const tip = tipOf(diary, dismissed, now)
  if (!tip) return null
  return (
    <Card title={tip.title} tinted>
      <p className={css.tip}>{tip.text}</p>
      <div className={css.tipActions}>
        <Button variant="quiet" onPress={onReport}>
          生成汇总
        </Button>
        <Button
          variant="quiet"
          onPress={() => {
            const seen = Object.fromEntries(tip.ids.map((id) => [id, Date.now()]))
            saveSetting(dismissedTipsSetting, { ...dismissed, ...seen }).catch(warnSave)
          }}
        >
          知道了
        </Button>
      </div>
    </Card>
  )
}

/** 经期还不够时，先列出别的已经记了多少 */
function Available({ diary, shown }: { diary: Diary; shown: (id: EntryId) => boolean }) {
  const { items } = diary
  const rows = [
    { id: 'temp', name: '体温曲线', count: listOf(items, 'temp').length, unit: '天' },
    { id: 'weight', name: '体重变化', count: listOf(items, 'weight').length, unit: '次' },
    { id: 'sex', name: '亲密次数', count: listOf(items, 'sex').length, unit: '次' },
    { id: 'symptom', name: '常见症状', count: listOf(items, 'symptom').length, unit: '次' },
  ] as const
  const ready = rows.filter((row) => row.count > 0 && shown(row.id))
  if (ready.length === 0) return null
  return (
    <Card title="已经可以看的">
      {ready.map(({ id, name, count, unit }) => (
        <InfoRow
          key={id}
          icon={entries[id].icon}
          warm={entries[id].warm}
          title={name}
          detail={`已记 ${count} ${unit}`}
        />
      ))}
    </Card>
  )
}

function CycleBars({ diary, range, onPick }: PartProps & { onPick: (id: string) => void }) {
  const { cycles } = summaryOf(diary, range)
  if (cycles.length === 0) return <p className={css.missing}>这段时间没有完整的周期</p>
  return (
    <Bars
      onPick={onPick}
      items={cycles.map((c) => ({
        id: c.periodId,
        label: dateText(c.start, diary.today),
        short: `${c.start.month}/${c.start.day}`,
        days: c.days,
        counted: c.skip === null,
      }))}
    />
  )
}

const position = (day: CalendarDate, from: CalendarDate, to: CalendarDate) =>
  day.compare(from) / Math.max(1, to.compare(from))

const toPoints = (points: readonly Point[], from: CalendarDate, to: CalendarDate) =>
  points.map((p) => ({
    x: position(p.day, from, to),
    value: p.value,
    label: dateText(p.day),
  }))

function TempCard({ diary, range }: PartProps) {
  const spans = tempSpans(diary, range)
  const [back, setBack] = useState(0)
  const index = spans.length - 1 - back
  const span = spans[index]
  if (!span) {
    const count = listOf(diary.items, 'temp').length
    if (count === 0) return null
    return (
      <Card title="基础体温">
        <p className={css.missing}>同一个周期里记两天以上，就能看到曲线</p>
      </Card>
    )
  }
  // 图上至少画两周，刚开始的周期才不会挤成一条竖线
  const shortest = span.from.add({ days: 13 })
  const to = span.to.compare(shortest) < 0 ? shortest : span.to
  const total = to.compare(span.from)
  const ticks = [0, 7, 14, 21, 28].filter((d) => d <= total)
  return (
    <Card
      title="基础体温"
      hint={`${dateText(span.from)} 至 ${dateText(span.to)}${span.periodDays > 0 ? '，浅色区域是经期' : ''}`}
    >
      <LineChart
        key={span.from.toString()}
        name="基础体温"
        unit="℃"
        digits={2}
        minSpan={0.8}
        points={toPoints(span.points, span.from, to)}
        ticks={ticks.map((d) => ({ x: d / Math.max(1, total), label: `第${d + 1}天` }))}
        shadeTo={Math.min(1, Math.max(0, span.periodDays - 1) / Math.max(1, total))}
      />
      {spans.length > 1 && (
        <div className={css.spanNav}>
          <Button
            variant="icon"
            aria-label="上一个周期的体温"
            isDisabled={index === 0}
            onPress={() => {
              setBack(back + 1)
            }}
          >
            <Icon name="left" />
          </Button>
          换一个周期看
          <Button
            variant="icon"
            aria-label="下一个周期的体温"
            isDisabled={back === 0}
            onPress={() => {
              setBack(back - 1)
            }}
          >
            <Icon name="right" />
          </Button>
        </div>
      )}
    </Card>
  )
}

/** 横轴上的月份，最多写六个 */
function monthTicks(from: CalendarDate, to: CalendarDate) {
  const months: CalendarDate[] = []
  for (let m = from.set({ day: 1 }); m.compare(to) <= 0; m = m.add({ months: 1 })) {
    if (m.compare(from) >= 0) months.push(m)
  }
  const step = Math.ceil(months.length / 6)
  return months
    .filter((_, i) => i % step === 0)
    .map((m) => ({
      x: position(m, from, to),
      label: m.month === 1 || months.length > 12 ? `${m.year % 100}年${m.month}月` : `${m.month}月`,
    }))
}

function WeightCard({ diary, range }: PartProps) {
  const points = weightPoints(diary, range)
  const [first] = points
  const last = points.at(-1)
  if (!first || !last || points.length < 2) {
    if (listOf(diary.items, 'weight').length === 0) return null
    return (
      <Card title="体重" hint="单位 kg">
        <p className={css.missing}>
          {points.length === 1 ? '再记一次就能看到变化' : '这段时间没有记体重'}
        </p>
      </Card>
    )
  }
  const ticks = monthTicks(first.day, last.day)
  return (
    <Card title="体重" hint="单位 kg">
      <LineChart
        name="体重"
        unit="kg"
        digits={1}
        minSpan={2}
        points={toPoints(points, first.day, last.day)}
        ticks={
          ticks.length >= 2
            ? ticks
            : [
                { x: 0, label: dateText(first.day) },
                { x: 1, label: dateText(last.day) },
              ]
        }
      />
    </Card>
  )
}

function SexCard({ diary, range }: PartProps) {
  if (listOf(diary.items, 'sex').length === 0) return null
  const months = sexByMonth(diary, range)
  const used = months.filter((m) => m.count > 0)
  if (used.length < 2) {
    const [only] = used
    return (
      <Card title="亲密次数">
        <p className={css.missing}>
          {only
            ? `${only.month.month}月记了 ${only.count} 次，有两个月的记录就能看到变化`
            : '这段时间没有记亲密'}
        </p>
      </Card>
    )
  }
  return (
    <Card title="亲密次数" hint={`每月次数，${diary.today.month}月到今天为止`}>
      <MonthBars
        name="亲密次数"
        items={months.map((m) => ({ label: `${m.month.month}月`, count: m.count }))}
      />
    </Card>
  )
}

function SymptomCard({ diary, range }: PartProps) {
  if (listOf(diary.items, 'symptom').length === 0) return null
  const counts = symptomCounts(diary, rangeStart(range, diary.today))
  return (
    <Card title="常见症状">
      {counts.length > 0 ? (
        <Ranks items={counts} />
      ) : (
        <p className={css.missing}>这段时间没有记症状</p>
      )}
    </Card>
  )
}
