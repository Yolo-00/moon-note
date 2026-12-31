import type { ComponentType } from 'react'
import type { FormProps } from './form-props'
import { MoodForm } from './mood/Form'
import { NoteForm } from './note/Form'
import { PeriodForm } from './period/Form'
import { SexForm } from './sex/Form'
import { SymptomForm } from './symptom/Form'
import { TempForm } from './temp/Form'
import { TestForm } from './test/Form'
import type { EntryId } from './types'
import { WeightForm } from './weight/Form'

/** 每种类型的填写表单，三套主题共用 */
export const forms: Record<EntryId, ComponentType<FormProps>> = {
  period: PeriodForm,
  sex: SexForm,
  symptom: SymptomForm,
  mood: MoodForm,
  note: NoteForm,
  weight: WeightForm,
  temp: TempForm,
  test: TestForm,
}
