import type { CapacitorConfig } from '@capacitor/cli'

// The app ID and the default https://localhost origin must never change: Android and the browser storage tie saved data to them.
const config: CapacitorConfig = { appId: 'com.agam.cycletracker', appName: 'Cycle', webDir: 'dist' }

export default config
