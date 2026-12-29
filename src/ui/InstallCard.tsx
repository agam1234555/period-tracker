import { useSyncExternalStore } from 'react'
import { canInstall, install, onInstallChange } from '../install'
import { isAndroidApp } from '../native'

export function InstallCard() {
  const ready = useSyncExternalStore(onInstallChange, canInstall)
  if (isAndroidApp() || matchMedia('(display-mode: standalone)').matches) return null
  const apple = /iPhone|iPad/.test(navigator.userAgent), android = /Android/.test(navigator.userAgent)
  return (
    <section className="card">
      <h2>Keep it on your phone</h2>
      <p>{ready ? 'Install Cycle to open it from your home screen, full screen and offline.'
        : apple ? 'Open the Share menu in Safari and choose Add to Home Screen.'
        : android ? 'Open the browser menu and choose Install app or Add to Home screen.'
        : 'On Android, choose Install app in the browser menu. On iPhone, open the Share menu in Safari and choose Add to Home Screen.'}</p>
      {ready && <button className="primary" onClick={() => void install()}>Install app</button>}
      <small>Browsers can clear data from sites that are not installed.</small>
    </section>
  )
}
