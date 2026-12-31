import { useState } from 'react'
import { Button } from '../../components/Button/Button'
import { Card } from '../../components/Card/Card'
import { ChooseMany, ChooseOne } from '../../components/Choice/Choice'
import { Note } from '../../components/Note/Note'
import {
  REPORT_PARTS,
  reportSetting,
  type ReportChoice,
  type ReportPart,
} from '../../settings/registry'
import { saveSetting, useDiary, useSetting } from '../../state/hooks'
import { SubPage } from '../me/SubPage'
import { Paper } from './Paper'
import css from './ReportPage.module.css'

const MONTHS: readonly { id: ReportChoice['months']; label: string }[] = [
  { id: '3', label: '3个月' },
  { id: '6', label: '6个月' },
  { id: '12', label: '1年' },
]

/** 给医生看的汇总 */
export function ReportPage({ onBack }: { onBack: () => void }) {
  const diary = useDiary()
  const saved = useSetting(reportSetting)
  // 存不住也能照常打印
  const [choice, setChoice] = useState(saved)
  const change = (next: ReportChoice) => {
    setChoice(next)
    saveSetting(reportSetting, next).catch(() => undefined)
  }
  return (
    <SubPage title="给医生看的汇总" wide onBack={onBack}>
      <div className={css.layout}>
        <div className={css.options}>
          <Card title="时间">
            <div className={css.gap} />
            <ChooseOne
              label="时间"
              hideLabel
              options={MONTHS}
              value={choice.months}
              onChange={(months) => {
                change({ ...choice, months })
              }}
            />
            <ChooseMany<ReportPart>
              label="包含内容"
              options={REPORT_PARTS}
              value={choice.parts}
              onChange={(parts) => {
                change({ ...choice, parts })
              }}
            />
          </Card>
          <Note>汇总没有加密，发给别人前请留意。</Note>
          <Button
            wide
            isDisabled={choice.parts.length === 0}
            onPress={() => {
              print()
            }}
          >
            打印或存为 PDF
          </Button>
        </div>
        <Paper diary={diary} choice={choice} />
      </div>
    </SubPage>
  )
}
