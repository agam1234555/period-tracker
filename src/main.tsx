import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { replaceAllDays } from './db'
import { demoDays, isDemo } from './demo'
import { todayDayNum } from './engine/analyze'
import { requestPersistence } from './persist'

if (isDemo()) await replaceAllDays(demoDays(todayDayNum()))
else void requestPersistence()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
