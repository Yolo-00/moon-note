import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ErrorBoundary } from './components/ErrorBoundary/ErrorBoundary'
import './globals.css'
import { CrashPage } from './pages/CrashPage'
import { PreviewPage } from './pages/PreviewPage'
import { startTheme } from './themes/store'

const root = document.getElementById('root')

// 被别的网页嵌入时不显示内容：<meta> 里的安全策略管不了这一项
if (root && window.top === window.self) {
  startTheme()
  createRoot(root).render(
    <StrictMode>
      <ErrorBoundary fallback={<CrashPage />}>
        <PreviewPage />
      </ErrorBoundary>
    </StrictMode>,
  )
}
