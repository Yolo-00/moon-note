import { useState } from 'react'
import type { SymptomInfo } from '../../lib/diary'
import { newId } from '../../records/save'
import { MAX_SYMPTOM_NAME } from '../../records/types'
import { commit } from '../../state/vault'
import { SAVE_FAILED } from '../../state/problems'
import { Button } from '../Button/Button'
import { ShortField } from '../Field/Field'
import { Note } from '../Note/Note'
import { Sheet } from '../Sheet/Sheet'

interface NameSheetProps {
  /** 要改名的症状；新增时为 null */
  symptom: SymptomInfo | null
  symptoms: readonly SymptomInfo[]
  onSaved: (id: string) => void
  onClose: () => void
}

/** 新增症状，或给自己加的症状改名 */
export function NameSheet({ symptom, symptoms, onSaved, onClose }: NameSheetProps) {
  const [name, setName] = useState(symptom?.name ?? '')
  const [problem, setProblem] = useState('')

  const save = async () => {
    const clean = name.trim()
    if (clean === '') {
      setProblem('还没有写名字。')
      return
    }
    if (symptoms.some((s) => s.name === clean && s.id !== symptom?.id)) {
      setProblem('已经有同名的症状了。')
      return
    }
    const id = symptom?.id ?? newId()
    try {
      await commit((items) => {
        const old = items.get(id)
        const now = Date.now()
        return [
          {
            id,
            kind: 'symptomDef',
            createdAt: old?.createdAt ?? now,
            updatedAt: old ? Math.max(now, old.updatedAt + 1) : now,
            name: clean,
            hidden: symptom?.hidden ?? false,
          },
        ]
      })
      onSaved(id)
    } catch {
      setProblem(SAVE_FAILED)
    }
  }

  return (
    <Sheet
      title={symptom ? '改名' : '新增症状'}
      onClose={onClose}
      footer={
        <Button wide onPress={() => void save()}>
          保存
        </Button>
      }
    >
      <ShortField
        label="症状名字"
        placeholder={`最多 ${MAX_SYMPTOM_NAME} 个字`}
        maxLength={MAX_SYMPTOM_NAME}
        value={name}
        onChange={(next) => {
          setName(next)
          setProblem('')
        }}
      />
      {problem && <Note alert>{problem}</Note>}
    </Sheet>
  )
}
