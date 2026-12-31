import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { ErrorBoundary } from './components/ErrorBoundary/ErrorBoundary'
import './globals.css'
import { CrashPage } from './pages/CrashPage'
import { startBackButton } from './state/back'
import { startGuard } from './state/guard'
import { startInstall } from './state/install'
import { startVault } from './state/vault'
import { startTheme } from './themes/store'

const root = document.getElementById('root')

// 被别的网页嵌入时不显示内容：<meta> 里的安全策略管不了这一项
if (root && window.top === window.self) {
  startTheme()
  startInstall()
  startBackButton()
  startGuard()
  void startVault()
  createRoot(root).render(
    <StrictMode>
      <ErrorBoundary fallback={<CrashPage />}>
        <App />
      </ErrorBoundary>
    </StrictMode>,
  )
}
