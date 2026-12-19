/** One row in the browser sidebar, read from the tab's mirrored active-page fields. */
export type BrowserSidebarTab = {
  id: string
  title: string
  url: string
  faviconUrl: string | null
  loading: boolean
  profileId: string | null
}

/**
 * What every sidebar section reads and does. Sections never touch the app store directly, so the
 * same sections can serve any browser surface that supplies this model.
 */
export type BrowserSidebarModel = {
  tabs: readonly BrowserSidebarTab[]
  activeTabId: string | null
  openTab: (url?: string) => void
  activateTab: (tabId: string) => void
  closeTab: (tabId: string) => void
}
