import { useMemo } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { appStoreActions } from '@/store/actions'
import { useAppStore } from '@/store/index'
import { GLOBAL_BROWSER_WORKTREE_ID } from '../../../../../shared/workspace/identity/global-browser-workspace-id'
import { ORCA_BROWSER_BLANK_URL } from '../../../../../shared/browser/browser-blank-page'
import type { BrowserWorkspace } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import type { BrowserSidebarModel, BrowserSidebarTab } from './browser-sidebar-model'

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

export function openGlobalBrowserTab(url: string = ORCA_BROWSER_BLANK_URL): void {
  appStoreActions.createBrowserTab(GLOBAL_BROWSER_WORKTREE_ID, url, {
    activate: true,
    // Why: the global Browser is always this desktop's own; never infer a runtime from the owner id.
    browserRuntimeEnvironmentId: null,
    focusAddressBar: url === ORCA_BROWSER_BLANK_URL
  })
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
    profileId: tab.sessionProfileId ?? null
  }
}

/** The global Browser page's adapter between Orca's browser store and the sidebar sections. */
export function useGlobalBrowserModel(): BrowserSidebarModel {
  const browserTabs = useGlobalBrowserTabs()
  const tabs = useMemo(() => browserTabs.map(toSidebarTab), [browserTabs])
  const activeTabId = useGlobalBrowserActiveTabId()
  return useMemo(
    () => ({
      tabs,
      activeTabId,
      openTab: openGlobalBrowserTab,
      activateTab: activateGlobalBrowserTab,
      closeTab: (tabId) => appStoreActions.closeBrowserTab(tabId)
    }),
    [tabs, activeTabId]
  )
}
