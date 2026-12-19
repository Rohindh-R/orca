import { useEffect, useMemo } from 'react'
import { useAppStoreEntry, useAppStoreKey } from '@/store/use-app-store-keys'
import { appStoreActions } from '@/store/actions'
import { useAppStore } from '@/store/index'
import { GLOBAL_BROWSER_WORKTREE_ID } from '../../../../../shared/workspace/identity/global-browser-workspace-id'
import { ORCA_BROWSER_BLANK_URL } from '../../../../../shared/browser/browser-blank-page'
import type {
  BrowserSessionProfile,
  BrowserWorkspace
} from '../../../../../shared/browser/workspaces/browser-workspace-types'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../../shared/execution-host/execution-host'
import type { BrowserSidebarModel, BrowserSidebarTab } from './browser-sidebar-model'
import {
  setGlobalBrowserActiveSpace,
  useGlobalBrowserBookmarks
} from '../bookmarks/global-browser-bookmarks-store'

const EMPTY_TABS: readonly BrowserWorkspace[] = []

export function useGlobalBrowserTabs(): readonly BrowserWorkspace[] {
  return useAppStoreKey(
    'browserTabsByWorktree',
    (tabs) => tabs[GLOBAL_BROWSER_WORKTREE_ID] ?? EMPTY_TABS
  )
}

export function useGlobalBrowserActiveTabId(): string | null {
  return useAppStoreKey(
    'activeBrowserTabIdByWorktree',
    (ids) => ids[GLOBAL_BROWSER_WORKTREE_ID] ?? null
  )
}

/** The toolbar and Settings name the Default profile 'default'; spaces store it as null. */
export function normalizeSpaceProfileId(profileId: string | null | undefined): string | null {
  return profileId && profileId !== 'default' ? profileId : null
}

export function openGlobalBrowserTab(
  url: string = ORCA_BROWSER_BLANK_URL,
  spaceProfileId: string | null = null
): string {
  return appStoreActions.createBrowserTab(GLOBAL_BROWSER_WORKTREE_ID, url, {
    activate: true,
    // Why: the global Browser is always this desktop's own; never infer a runtime from the owner id.
    browserRuntimeEnvironmentId: null,
    sessionProfileId: spaceProfileId,
    focusAddressBar: url === ORCA_BROWSER_BLANK_URL
  }).id
}

/** Mirrors the tab strip's activation (group focus, unified tab, browser selection) for the global owner. */
export function activateGlobalBrowserTab(tabId: string): void {
  const state = useAppStore.getState()
  const unifiedTab = (state.unifiedTabsByWorktree[GLOBAL_BROWSER_WORKTREE_ID] ?? []).find(
    (tab) => tab.contentType === 'browser' && tab.entityId === tabId
  )
  if (unifiedTab) {
    state.focusGroup(GLOBAL_BROWSER_WORKTREE_ID, unifiedTab.groupId)
    state.activateTab(unifiedTab.id, { worktreeId: GLOBAL_BROWSER_WORKTREE_ID })
  }
  state.setActiveBrowserTab(tabId, GLOBAL_BROWSER_WORKTREE_ID)
}

function toSidebarTab(tab: BrowserWorkspace): BrowserSidebarTab {
  return {
    id: tab.id,
    title: tab.title,
    url: tab.url,
    faviconUrl: tab.faviconUrl,
    loading: tab.loading,
    profileId: normalizeSpaceProfileId(tab.sessionProfileId)
  }
}

function setGlobalBrowserSpace(
  profileId: string | null,
  spaceTabs: (profileId: string | null) => readonly BrowserSidebarTab[]
): void {
  setGlobalBrowserActiveSpace(profileId)
  // Arc-style: entering a space shows its most recent tab.
  const last = spaceTabs(profileId).at(-1)
  if (last) {
    activateGlobalBrowserTab(last.id)
  }
}

/** Shows the neighbour in the same space before closing the active tab, so focus never leaves it. */
function closeGlobalBrowserTab(
  tabId: string,
  spaceTabs: readonly BrowserSidebarTab[],
  activeTabId: string | null
): void {
  if (tabId === activeTabId) {
    const index = spaceTabs.findIndex((tab) => tab.id === tabId)
    const next = spaceTabs[index + 1] ?? spaceTabs[index - 1]
    if (next) {
      activateGlobalBrowserTab(next.id)
    }
  }
  appStoreActions.closeBrowserTab(tabId)
}

const NO_PROFILES: readonly BrowserSessionProfile[] = []

/** Space ids this desktop's profiles offer; null until the list has loaded. */
function useKnownSpaceIds(): ReadonlySet<string | null> | null {
  const listed = useAppStoreEntry('browserSessionProfilesByHostId', LOCAL_EXECUTION_HOST_ID)
  const profiles = listed ?? NO_PROFILES
  useEffect(() => {
    void appStoreActions.fetchBrowserSessionProfiles(LOCAL_EXECUTION_HOST_ID)
  }, [])
  return useMemo(
    () =>
      profiles.length === 0
        ? null
        : new Set(
            profiles
              .filter((profile) => !profile.owner)
              .map((profile) => normalizeSpaceProfileId(profile.id))
          ),
    [profiles]
  )
}

/** A tab whose profile was deleted shows in the Default space instead of in no space at all. */
function spaceOf(tab: BrowserSidebarTab, known: ReadonlySet<string | null> | null): string | null {
  return known === null || known.has(tab.profileId) ? tab.profileId : null
}

/** The global Browser page's adapter between Orca's browser store and the sidebar sections. */
export function useGlobalBrowserModel(): BrowserSidebarModel {
  const browserTabs = useGlobalBrowserTabs()
  const known = useKnownSpaceIds()
  const allTabs = useMemo(() => browserTabs.map(toSidebarTab), [browserTabs])
  const spaceProfileId = useGlobalBrowserBookmarks((state) => state.bookmarks.activeSpaceProfileId)
  const tabs = useMemo(
    () => allTabs.filter((tab) => spaceOf(tab, known) === spaceProfileId),
    [allTabs, known, spaceProfileId]
  )
  const storeActiveTabId = useGlobalBrowserActiveTabId()
  const activeTabId = tabs.some((tab) => tab.id === storeActiveTabId) ? storeActiveTabId : null
  return useMemo(
    () => ({
      spaceProfileId,
      tabs,
      activeTabId,
      openTab: (url) => openGlobalBrowserTab(url, spaceProfileId),
      openUrl: (url) => {
        const open = tabs.find((tab) => tab.url === url)
        if (open) {
          activateGlobalBrowserTab(open.id)
          return open.id
        }
        return openGlobalBrowserTab(url, spaceProfileId)
      },
      activateTab: activateGlobalBrowserTab,
      closeTab: (tabId) => closeGlobalBrowserTab(tabId, tabs, activeTabId),
      setSpace: (profileId) =>
        setGlobalBrowserSpace(profileId, (id) =>
          allTabs.filter((tab) => spaceOf(tab, known) === id)
        )
    }),
    [allTabs, known, tabs, activeTabId, spaceProfileId]
  )
}
