import { TABS, type Tab } from './tabs'
import { tap } from './haptics'

export function TabBar({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  return (
    <nav className="tabs" aria-label="Main">
      <span className="brand" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26"><path d="M12 2C16 8 19 11 19 15.500A7 6.800 0 0 1 5 15.500C5 11 8 8 12 2Z" /></svg>Cycle</span>
      <div className="tabs-in" role="tablist">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} role="tab" id={`tab-${id}`} aria-selected={tab === id} aria-controls="panel" className="tab" onClick={() => { tap(); onTab(id) }}>
            <Icon />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </nav>
  )
}
