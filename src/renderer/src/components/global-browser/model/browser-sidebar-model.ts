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
  /** The active space's browser profile; null is the Default profile. */
  spaceProfileId: string | null
  /** Open tabs in the active space only. */
  tabs: readonly BrowserSidebarTab[]
  activeTabId: string | null
  /** Opens a tab in the active space and returns its id. */
  openTab: (url?: string) => string
  /** Shows an open tab already on this URL in the space, else opens one; returns the tab's id. */
  openUrl: (url: string) => string
  activateTab: (tabId: string) => void
  closeTab: (tabId: string) => void
  setSpace: (profileId: string | null) => void
}
