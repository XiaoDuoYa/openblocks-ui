import { createRoot } from 'react-dom/client'
import { App } from './app/App.js'
import { setupTheme } from './app/theme.js'
import { restoreConnections } from './services/settings.js'
import { ensureKatex } from './services/markdown/katex.js'
import './app/theme.css'
import './app/global.css'

ensureKatex()
setupTheme()

void restoreConnections().then(() => {
  createRoot(document.getElementById('root') as HTMLElement).render(<App />)
})
