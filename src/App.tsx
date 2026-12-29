import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { loadDays, loadLock, loadProfile, saveDays, saveProfile } from './db'
import { isDemo } from './demo'
import { isoDay, todayDayNum, type DayRecord, type Days } from './engine/analyze'
import { forecast } from './engine/forecast'
import { computeInsights, expectNow } from './insights'
import { computeHistory } from './history'
import { RELOCK_MS } from './lock'
import { cycleNotes } from './notes'
import { ageOf, fertileShown, isTeen, limitsFor, priorFor, type Profile } from './profile'
import { listPeriods, periodSpan } from './periods'
import { buildReport } from './report'
import { periodInProgress, type Change } from './periodLogging'
import { ForecastCard } from './ui/ForecastCard'
import { PeriodBar } from './ui/PeriodBar'
import { Calendar, type View } from './ui/Calendar'
import { DayEditor } from './ui/DayEditor'
import { InsightsCard } from './ui/InsightsCard'
import { HistoryCard } from './ui/HistoryCard'
import { InstallCard } from './ui/InstallCard'
import { BackupPanel } from './ui/BackupPanel'
import { SetupCard } from './ui/SetupCard'
import { LockScreen } from './ui/LockScreen'
import { NotesCard } from './ui/NotesCard'
import { PeriodsCard } from './ui/PeriodsCard'
import { Report } from './ui/Report'
import { LockCard, ProfileCard } from './ui/Settings'
import { Sheet } from './ui/Sheet'
import { TabBar } from './ui/TabBar'
import { TABS, type Tab } from './ui/tabs'
import { VIBE_TEXT, vibeOf } from './ui/vibe'
import { useBack } from './ui/useBack'
import { useWide } from './ui/useWide'
import { subscribeDateRollover } from './ui/today'

const DEMO = isDemo()
const NO_DAYS: Days = {} // stable reference while the first query loads
const NO_PROFILE: Profile = {}
const fullDate = (n: number) => new Date(n * 864e5).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })
const shortDate = (n: number) => new Date(n * 864e5).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })
const longDate = (n: number) => new Date(n * 864e5).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' })

/** Asks for the passcode, if one is set, on opening and after a minute in the background. */
export default function App() {
  const lock = useLiveQuery(loadLock, [])
  const [open, setOpen] = useState(false)
  const [hadLock, setHadLock] = useState<boolean | null>(null)
  if (lock !== undefined && hadLock === null) setHadLock(lock !== null) // a passcode set just now must not lock its owner out
  useEffect(() => {
    let left = 0
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') left = Date.now()
      else if (left && Date.now() - left >= RELOCK_MS) { setOpen(false); setHadLock(true) }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])
  if (lock === undefined) return null
  if (lock && hadLock && !open) return <LockScreen lock={lock} onOpen={() => setOpen(true)} />
  return <Main />
}

function Main() {
  const [today, setToday] = useState(() => todayDayNum())

  useEffect(() => {
    return subscribeDateRollover(setToday)
  }, [])
  // Live query: any write (including undo) re-renders and recomputes the forecast.
  // `undefined` while the first read is in flight, so existing users never see the setup card flash up.
  const loaded = useLiveQuery(loadDays, [])
  const days: Days = loaded ?? NO_DAYS
  const profile = useLiveQuery(loadProfile, []) ?? NO_PROFILE
  const year = new Date(today * 864e5).getUTCFullYear()
  const age = ageOf(profile, year), teen = isTeen(profile, year)
  const showFertile = fertileShown(profile, year)
  const f = useMemo(() => forecast(days, today, priorFor(profile, year)), [days, today, profile, year])
  const insights = useMemo(() => computeInsights(days), [days])
  const history = useMemo(() => computeHistory(days, today), [days, today])
  const notes = useMemo(() => cycleNotes(history, limitsFor(age, teen)), [history, age, teen])
  const [report, setReport] = useState(false)
  const ongoing = useMemo(() => periodInProgress(days, today), [days, today])
  const openStart = ongoing?.start ?? null
  const periods = useMemo(() => listPeriods(days, openStart), [days, openStart])

  const wide = useWide()
  const vibe = vibeOf(f, ongoing?.dayNumber ?? null, today, showFertile)
  const expect = expectNow(insights, ongoing ? 'period' : vibe === 'soon' ? 'pre' : null)
  const t = new Date(today * 864e5)
  const [tab, setTab] = useState<Tab>('today')
  const [view, setView] = useState<View>({ y: t.getUTCFullYear(), m: t.getUTCMonth() })
  const [sel, setSel] = useState(today)
  const [sheet, setSheet] = useState(false)
  const [setupSkipped, setSetupSkipped] = useState(false)
  // One-level undo; a single action can touch several days (e.g. "Period ended"), so it stores them all.
  const [last, setLast] = useState<Change[] | null>(null)

  const apply = async (changes: Change[]) => {
    if (!changes.length) return
    setLast(changes.map((c) => ({ date: c.date, next: (days[c.date] ?? {}) as DayRecord })))
    await saveDays(changes)
  }
  const undo = async () => {
    if (!last) return
    await saveDays(last) // an empty record deletes the row
    setLast(null)
  }
  const closeSheet = useCallback(() => setSheet(false), [])
  const selectTab = (next: Tab) => { setTab(next); setSheet(false); setReport(false); window.scrollTo?.(0, 0) }
  const sheetOpen = sheet && !wide && tab === 'calendar', reportOpen = report && tab === 'insights'
  useBack((tab === 'today' ? 0 : 1) + (sheetOpen || reportOpen ? 1 : 0), () => {
    if (sheetOpen) setSheet(false)
    else if (reportOpen) setReport(false)
    else selectTab('today')
  })
  const openDay = (d: number) => {
    const at = new Date(d * 864e5)
    setSel(d)
    setView({ y: at.getUTCFullYear(), m: at.getUTCMonth() })
    selectTab('calendar')
  }
  /** Open the calendar on the day the unlogged period was expected. */
  const findMissed = () => { if (f) openDay(today - f.lateBy) }
  const setup = loaded !== undefined && Object.keys(days).length === 0 && !setupSkipped
  const onDayChange = (date: string, next: DayRecord) => apply([{ date, next }])

  return (
    <>
      {DEMO && (
        <aside className="demo-bar">
          <span>Demo with made-up data. Change anything you like.</span>
          <a href={import.meta.env.BASE_URL}>Use the real app</a>
        </aside>
      )}
      <main className={`${tab} v-${vibe}`}>
        <div id="panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        <header className="title">
          <h1>{tab === 'today' ? <><span>{longDate(today)}</span>{VIBE_TEXT[vibe]}</> : TABS.find((x) => x.id === tab)!.label}</h1>
          {last && <button className="link" onClick={undo}>Undo</button>}
        </header>

        {tab === 'today' && (setup
          ? <SetupCard today={today} profile={profile} onProfile={saveProfile} onApply={apply} onSkip={() => setSetupSkipped(true)} />
          : (
            <div className="split">
              <ForecastCard f={f} days={days} today={today} ongoing={ongoing} showFertile={showFertile} expect={expect} lastPeriod={periods.length ? periodSpan(periods[0], shortDate) : null} onMissed={findMissed} />
              <div className="side">
                <PeriodBar days={days} today={today} sel={today} ongoing={ongoing} onApply={apply} onOtherDay={() => openDay(today)} />
                <DayEditor day={today} today={today} log={days[isoDay(today)]} onChange={onDayChange} />
              </div>
            </div>
          )
        )}

        {tab === 'calendar' && (
          <div className="split">
            <Calendar view={view} days={days} f={f} today={today} sel={sel} expected={ongoing?.expectedDays} showFertile={showFertile} onSel={(d) => { setSel(d); setSheet(!wide) }} onView={setView} />
            <div className="side">
              <PeriodBar days={days} today={today} sel={sel} ongoing={ongoing} onApply={apply} />
              {wide && <DayEditor day={sel} today={today} log={days[isoDay(sel)]} onChange={onDayChange} />}
            </div>
          </div>
        )}

        {reportOpen && <Report r={buildReport(history, insights, notes, age, today, fullDate)} onClose={() => setReport(false)} />}
        {tab === 'insights' && !report && (
          <div className="cols">
            <NotesCard notes={notes} />
            <PeriodsCard periods={periods} today={today} onOpen={openDay} />
            <HistoryCard history={history} />
            <InsightsCard insights={insights} days={days} />
            {history.rows.length > 0 && <button className="secondary" onClick={() => { setReport(true); window.scrollTo?.(0, 0) }}>Make a summary for a doctor</button>}
          </div>
        )}

        {tab === 'more' && (
          <div className="cols">
            <ProfileCard profile={profile} year={year} onChange={saveProfile} />
            <LockCard />
            <BackupPanel onRestored={() => setLast(null)} />
            <InstallCard />
            <section className="card">
              <h2>About</h2>
              <p>Everything you log stays on this device. There are no accounts and nothing is sent anywhere.</p>
              {!DEMO && <p><a href="?demo">Look around with sample data</a> (kept separate from yours)</p>}
              <small>Predictions are estimates, not medical advice or contraception.</small>
            </section>
          </div>
        )}
        </div>
      </main>

      <Sheet open={sheetOpen} title={longDate(sel)} onClose={closeSheet}>
        {sel <= today && <PeriodBar days={days} today={today} sel={sel} ongoing={ongoing} onApply={apply} />}
        <DayEditor day={sel} today={today} log={days[isoDay(sel)]} onChange={onDayChange} />
      </Sheet>

      <TabBar tab={tab} onTab={selectTab} />
    </>
  )
}
