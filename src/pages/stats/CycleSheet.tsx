import { useState } from 'react'
import { Button } from '../../components/Button/Button'
import { Note } from '../../components/Note/Note'
import { Sheet } from '../../components/Sheet/Sheet'
import { Switch } from '../../components/Switch/Switch'
import type { Cycle } from '../../lib/cycles'
import { currentDate, dateText } from '../../lib/dates'
import { isKind } from '../../records/types'
import { saveProblem } from '../../state/problems'
import { showToast } from '../../state/toast'
import { commit } from '../../state/vault'
import css from './StatsPage.module.css'

const REASON = {
  gap: '短于 15 天或长于 60 天，多半是漏记了，已自动不计入平均。',
  paused: '和暂停预测的时间重叠，已自动不计入平均。',
}

export function CycleSheet({ cycle, onClose }: { cycle: Cycle; onClose: () => void }) {
  const [excluded, setExcluded] = useState(cycle.skip === 'excluded')
  const [problem, setProblem] = useState('')
  const today = currentDate()
  const auto = cycle.skip === 'gap' || cycle.skip === 'paused' ? REASON[cycle.skip] : null

  const save = async () => {
    try {
      await commit((items) => {
        const old = items.get(cycle.periodId)
        if (!isKind(old, 'period') || old.excluded === excluded) return []
        return [{ ...old, excluded, updatedAt: Math.max(Date.now(), old.updatedAt + 1) }]
      })
      onClose()
      showToast('已保存')
    } catch (error) {
      setProblem(saveProblem(error))
    }
  }

  return (
    <Sheet
      title="周期详情"
      onClose={onClose}
      closeText={auto ? '关闭' : '取消'}
      notice={problem && <Note alert>{problem}</Note>}
      footer={
        !auto && (
          <Button wide onPress={() => void save()}>
            保存
          </Button>
        )
      }
    >
      <div className={css.big}>
        {cycle.days}
        <i>天</i>
      </div>
      <p className={css.dates}>
        {dateText(cycle.start, today)} 至 {dateText(cycle.last, today)}
      </p>
      {auto ? (
        <Note>{auto}</Note>
      ) : (
        <div className={css.exclude}>
          <Switch value={excluded} onChange={setExcluded} label="不计入平均">
            不计入平均
            <small>生病、熬夜等造成的异常周期可以排除</small>
          </Switch>
        </div>
      )}
    </Sheet>
  )
}
