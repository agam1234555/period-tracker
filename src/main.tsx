import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/familjen-grotesk'
import '@fontsource-variable/unbounded'
import './index.css'
import App from './App.tsx'
import { eraseEverything, replaceAllDays } from './db'
import { demoDays, isDemo } from './demo'
import { todayDayNum } from './engine/analyze'
import { listenForInstall } from './install'
import { requestPersistence } from './persist'

listenForInstall()

if (isDemo()) {
  await eraseEverything() // the demo starts fresh every time, settings and passcode included
  await replaceAllDays(demoDays(todayDayNum()), { birthYear: new Date().getFullYear() - 27 })
} else void requestPersistence()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
