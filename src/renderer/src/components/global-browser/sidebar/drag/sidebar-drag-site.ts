import { findBookmarkNode } from '../../../../../../shared/browser/global-browser/bookmarks/global-browser-bookmarks-tree'
import type { GlobalBrowserBookmarks } from '../../../../../../shared/browser/global-browser/bookmarks/global-browser-bookmarks-types'
import type { SavableSite } from '../../bookmarks/global-browser-bookmark-actions'
import type { BrowserSidebarModel } from '../../model/browser-sidebar-model'
import type { BrowserSidebarDragItem } from './browser-sidebar-drag'

/** The site a dragged row stands for, so any target can save it; null for folders and gone rows. */
export function siteForDragItem(
  item: BrowserSidebarDragItem,
  model: BrowserSidebarModel,
  bookmarks: GlobalBrowserBookmarks,
  space: string
): SavableSite | null {
  if (item.kind === 'tab') {
    const tab = model.tabs.find((candidate) => candidate.id === item.tabId)
    return tab ? { title: tab.title, url: tab.url, faviconUrl: tab.faviconUrl } : null
  }
  const node =
    item.kind === 'favorite'
      ? (bookmarks.favorites.find((favorite) => favorite.id === item.id) ?? null)
      : findBookmarkNode(bookmarks.pinnedBySpace[space] ?? [], item.id)
  return node?.kind === 'link'
    ? { title: node.title, url: node.url, faviconUrl: node.faviconUrl }
    : null
}
