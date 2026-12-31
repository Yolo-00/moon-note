import { useState } from 'react'
import { Button } from '../../components/Button/Button'
import { ListCard } from '../../components/Card/Card'
import { NameSheet } from '../../components/NameSheet/NameSheet'
import { Switch } from '../../components/Switch/Switch'
import type { SymptomInfo } from '../../lib/diary'
import { symptomCounts } from '../../lib/stats'
import { useDiary } from '../../state/hooks'
import { SAVE_FAILED } from '../../state/problems'
import { showToast } from '../../state/toast'
import { commit } from '../../state/vault'
import css from './me.module.css'
import { SubPage } from './SubPage'

const setHidden = (symptom: SymptomInfo, hidden: boolean) =>
  commit((items) => {
    const old = items.get(symptom.id)
    const now = Date.now()
    return [
      {
        id: symptom.id,
        kind: 'symptomDef',
        createdAt: old?.createdAt ?? now,
        updatedAt: old ? Math.max(now, old.updatedAt + 1) : now,
        name: symptom.name,
        hidden,
      },
    ]
  })

export function SymptomsPage({ onBack }: { onBack: () => void }) {
  const diary = useDiary()
  const [naming, setNaming] = useState<SymptomInfo | 'new' | null>(null)
  const used = new Map(symptomCounts(diary, null, Infinity).map((s) => [s.id, s.count]))
  const detail = ({ id, hidden, custom }: SymptomInfo) => {
    const count = used.get(id)
    return [custom ? '自己加的' : '', count ? `用过 ${count} 次` : '', hidden ? '已隐藏' : '']
      .filter(Boolean)
      .join('，')
  }
  return (
    <SubPage title="自定义症状" onBack={onBack}>
      <div className={css.stack}>
        <ListCard>
          {diary.symptoms.map((symptom) => (
            <div key={symptom.id} className={css.symptom}>
              <Switch
                label={`显示${symptom.name}`}
                value={!symptom.hidden}
                onChange={(show) => {
                  setHidden(symptom, !show).catch(() => {
                    showToast(SAVE_FAILED)
                  })
                }}
              >
                <span className={symptom.hidden ? css.off : ''}>{symptom.name}</span>
                <div className={css.backup}>{detail(symptom)}</div>
              </Switch>
              {symptom.custom && (
                <Button
                  variant="muted"
                  aria-label={`给${symptom.name}改名`}
                  onPress={() => {
                    setNaming(symptom)
                  }}
                >
                  改名
                </Button>
              )}
            </div>
          ))}
        </ListCard>
        <Button
          wide
          onPress={() => {
            setNaming('new')
          }}
        >
          新增症状
        </Button>
        <p className={css.hint}>隐藏后不能再选，以前的记录还在</p>
      </div>
      {naming && (
        <NameSheet
          symptom={naming === 'new' ? null : naming}
          symptoms={diary.symptoms}
          onClose={() => {
            setNaming(null)
          }}
          onSaved={() => {
            setNaming(null)
          }}
        />
      )}
    </SubPage>
  )
}
