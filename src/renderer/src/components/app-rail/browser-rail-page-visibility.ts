import type { GlobalSettings } from '../../../../shared/settings/global-settings-types'
import { isWebClientLocation } from '@/app-shell/platform/web-client-location'

type BrowserEntrySettings = Partial<Pick<GlobalSettings, 'showBrowserButton'>> | null

/** Off until checked in the rail's Customize menu; the global Browser hosts webviews, so it is desktop-only. */
export function shouldShowBrowserRailPage(
  settings: BrowserEntrySettings | undefined,
  webClient = isWebClientLocation()
): boolean {
  return settings?.showBrowserButton === true && !webClient
}
