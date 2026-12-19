import { useMemo } from 'react'
import {
  browserSpaceKey,
  type BrowserBookmarkNode
} from '../../../../../shared/browser/global-browser/bookmarks/global-browser-bookmarks-types'
import type { BrowserSidebarModel } from '../model/browser-sidebar-model'
import { useBookmarkTabLinks } from './bookmark-tab-links'
import { useGlobalBrowserBookmarks } from './global-browser-bookmarks-store'
import { resolveBookmarkTabs } from './resolve-bookmark-tabs'

function collectLinks(
  nodes: readonly BrowserBookmarkNode[],
  into: { id: string; url: string }[]
): void {
  for (const node of nodes) {
    if (node.kind === 'link') {
      into.push({ id: node.id, url: node.url })
    } else {
      collectLinks(node.children, into)
    }
  }
}

/** Bookmark id → the open tab it shows in the active space; favorites first, then pinned order. */
export function useBookmarkTabMap(model: BrowserSidebarModel): Record<string, string> {
  const bookmarks = useGlobalBrowserBookmarks((state) => state.bookmarks)
  const opened = useBookmarkTabLinks((state) => state.tabIdByBookmarkId)
  const space = browserSpaceKey(model.spaceProfileId)
  return useMemo(() => {
    const entries: { id: string; url: string }[] = []
    collectLinks(bookmarks.favorites, entries)
    collectLinks(bookmarks.pinnedBySpace[space] ?? [], entries)
    return resolveBookmarkTabs(entries, model.tabs, opened)
  }, [bookmarks, opened, space, model.tabs])
}
