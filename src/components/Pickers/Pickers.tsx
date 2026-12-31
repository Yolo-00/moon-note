import { useTheme } from '../../themes/store'
import { ChooseOptional } from '../Choice/Choice'
import { levels } from '../Choice/options'
import { ThemePart } from '../ThemePart/ThemePart'
import type { LevelPickerProps } from './types'

function Chips({ label, names, value, onChange }: LevelPickerProps) {
  return (
    <ChooseOptional
      label={label}
      look="chips"
      options={levels(names)}
      value={value === null ? null : String(value)}
      onChange={(id) => {
        onChange(id === null ? null : Number(id))
      }}
    />
  )
}

export function MoodPicker(props: LevelPickerProps) {
  const { theme } = useTheme()
  return <ThemePart part={theme.parts.MoodPicker} standard={Chips} props={props} />
}

export function LevelPicker(props: LevelPickerProps) {
  const { theme } = useTheme()
  return <ThemePart part={theme.parts.LevelPicker} standard={Chips} props={props} />
}
