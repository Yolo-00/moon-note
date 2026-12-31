import { useState } from 'react'
import { I18nProvider } from 'react-aria-components'
import { Toast } from './components/Toast/Toast'
import { UpdatePrompt } from './components/UpdatePrompt/UpdatePrompt'
import { Main } from './pages/Main'
import { BackfillPage } from './pages/start/BackfillPage'
import { ProblemPage } from './pages/start/ProblemPage'
import { StartPages } from './pages/start/StartPages'
import { UnlockPage } from './pages/start/UnlockPage'
import { useVault } from './state/vault'

function Pages() {
  const { phase } = useVault()
  /** 刚设好密码，先补录经期 */
  const [isNew, setIsNew] = useState(false)
  switch (phase) {
    case 'loading':
      return null
    case 'new':
      return <StartPages onNew={setIsNew} />
    case 'locked':
      return <UnlockPage />
    case 'open':
      return isNew ? (
        <BackfillPage
          onDone={() => {
            setIsNew(false)
          }}
        />
      ) : (
        <Main />
      )
    case 'unavailable':
      return <ProblemPage damaged={false} />
    case 'damaged':
      return <ProblemPage damaged />
  }
}

export const App = () => (
  <I18nProvider locale="zh-CN">
    <Pages />
    <Toast />
    <UpdatePrompt />
  </I18nProvider>
)
