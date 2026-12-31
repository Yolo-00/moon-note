import { useState } from 'react'
import { isInstalled, platformOf } from '../../state/install'
import { createVault, skipInstall, useVault } from '../../state/vault'
import { ImportPage } from '../me/ImportPage'
import { InstallPage } from './InstallPage'
import { SetPasswordPage } from './SetPasswordPage'
import css from './start.module.css'

/** 第一次打开：安装引导、设密码，或从备份恢复 */
export function StartPages({ onNew }: { onNew: (isNew: boolean) => void }) {
  const { installSeen } = useVault()
  const [restoring, setRestoring] = useState(false)
  const platform = platformOf(navigator.userAgent, navigator.maxTouchPoints)

  if (platform !== 'desktop' && !installSeen && !isInstalled()) {
    return <InstallPage platform={platform} onSkip={skipInstall} />
  }
  if (restoring) {
    return (
      <main className={css.restore}>
        <ImportPage
          restoring
          onBack={() => {
            setRestoring(false)
          }}
          onImport={(build, content, password) =>
            createVault(password, { items: build(new Map()), draft: content.draft })
          }
        />
      </main>
    )
  }
  return (
    <SetPasswordPage
      onRestore={() => {
        setRestoring(true)
      }}
      onCreate={async (password) => {
        onNew(true)
        try {
          await createVault(password)
        } catch (error) {
          onNew(false)
          throw error
        }
      }}
    />
  )
}
