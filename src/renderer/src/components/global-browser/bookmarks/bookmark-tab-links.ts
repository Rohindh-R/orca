import { create } from 'zustand'

/**
 * Which open tab each pinned site or favorite opened, for this window's session. A linked tab
 * lives in its bookmark's row instead of the Tabs list, and clicking the bookmark returns to it
 * even after the page has navigated away from the saved URL.
 */
export const useBookmarkTabLinks = create<{ tabIdByBookmarkId: Record<string, string> }>(() => ({
  tabIdByBookmarkId: {}
}))

export function linkBookmarkToTab(bookmarkId: string, tabId: string): void {
  useBookmarkTabLinks.setState((state) => ({
    tabIdByBookmarkId: { ...state.tabIdByBookmarkId, [bookmarkId]: tabId }
  }))
}

export function unlinkBookmark(bookmarkId: string): void {
  useBookmarkTabLinks.setState((state) => {
    const { [bookmarkId]: _removed, ...rest } = state.tabIdByBookmarkId
    return { tabIdByBookmarkId: rest }
  })
}

/** Shows the bookmark's tab (from useBookmarkTabMap) if open, else opens one and links it. */
export function openBookmark(
  bookmark: { id: string; url: string },
  shownTabId: string | undefined,
  model: { activateTab: (tabId: string) => void; openTab: (url?: string) => string }
): void {
  if (shownTabId) {
    model.activateTab(shownTabId)
    return
  }
  linkBookmarkToTab(bookmark.id, model.openTab(bookmark.url))
}
