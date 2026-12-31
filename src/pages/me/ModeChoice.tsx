import { ChooseOne } from '../../components/Choice/Choice'
import { showToast } from '../../state/toast'
import { chooseTheme } from '../../state/theme-sync'
import { useTheme } from '../../themes/store'
import type { Mode } from '../../themes/types'

const MODES: readonly { id: Mode; label: string }[] = [
  { id: 'light', label: '浅色' },
  { id: 'dark', label: '深色' },
  { id: 'system', label: '跟随系统' },
]

export function ModeChoice() {
  const { mode } = useTheme()
  return (
    <ChooseOne
      label="深浅色"
      hideLabel
      options={MODES}
      value={mode}
      onChange={(next) => {
        chooseTheme({ mode: next }).catch(() => {
          showToast('已换好，但没有存住，下次打开会变回来')
        })
      }}
    />
  )
}
