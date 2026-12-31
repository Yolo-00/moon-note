import { useEffect } from 'react'
import { modeSetting, themeSetting } from '../settings/registry'
import { settingId } from '../settings/define'
import { setTheme } from '../themes/store'
import type { Mode } from '../themes/types'
import { settingChange, useSetting } from './hooks'
import { commit, useVault } from './vault'

/** 解锁后以加密里存的主题为准，锁定页用的那份跟着对齐 */
export function useThemeSync() {
  const { items } = useVault()
  const id = useSetting(themeSetting)
  const mode = useSetting(modeSetting)
  const hasTheme = items.has(settingId(themeSetting))
  const hasMode = items.has(settingId(modeSetting))
  useEffect(() => {
    if (hasTheme || hasMode) setTheme({ id, mode })
  }, [hasTheme, hasMode, id, mode])
}

/** 换主题或深浅色：先马上换，再存 */
export async function chooseTheme(patch: { id?: string; mode?: Mode }) {
  setTheme(patch)
  await commit((items) => [
    ...(patch.id === undefined ? [] : [settingChange(themeSetting, patch.id, items)]),
    ...(patch.mode === undefined ? [] : [settingChange(modeSetting, patch.mode, items)]),
  ])
}
