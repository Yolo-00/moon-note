import { useState } from 'react'
import { ChooseMany, ChooseOptional } from '../../components/Choice/Choice'
import { levels } from '../../components/Choice/options'
import { NoteField } from '../../components/Field/Field'
import { NameSheet } from '../../components/NameSheet/NameSheet'
import { TimeField } from '../../components/TimeField/TimeField'
import css from '../form.module.css'
import type { FormProps } from '../form-props'
import { MAX_NOTE } from '../types'
import { DISCHARGE } from '.'

export function SymptomForm({ form, onChange, diary }: FormProps) {
  const [naming, setNaming] = useState(false)
  // 隐藏的不能再选，但这条已经选过的要留着
  const options = diary.symptoms
    .filter((s) => !s.hidden || form.tags.includes(s.id))
    .map((s) => ({ id: s.id, label: s.name }))
  return (
    <>
      <TimeField
        label="时间"
        value={form.at}
        onChange={(at) => {
          onChange({ at })
        }}
      />
      <ChooseMany
        label="今天有哪些不舒服，可多选"
        options={options}
        value={form.tags}
        onChange={(tags) => {
          onChange({ tags })
        }}
        extra={
          <button
            type="button"
            className={css.custom}
            onClick={() => {
              setNaming(true)
            }}
          >
            ＋ 自定义
          </button>
        }
      />
      <ChooseOptional
        label="白带"
        look="chips"
        options={levels(DISCHARGE)}
        value={form.discharge === null ? null : String(form.discharge)}
        onChange={(id) => {
          onChange({ discharge: id === null ? null : Number(id) })
        }}
      />
      <NoteField
        label="备注"
        rows={2}
        maxLength={MAX_NOTE}
        value={form.note}
        onChange={(note) => {
          onChange({ note })
        }}
      />
      {naming && (
        <NameSheet
          symptom={null}
          symptoms={diary.symptoms}
          onClose={() => {
            setNaming(false)
          }}
          onSaved={(id) => {
            setNaming(false)
            if (!form.tags.includes(id)) onChange({ tags: [...form.tags, id] })
          }}
        />
      )}
    </>
  )
}
