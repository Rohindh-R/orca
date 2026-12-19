import type { GlobalBrowserBookmarks } from '../../../../../../../shared/browser/global-browser/bookmarks/global-browser-bookmarks-types'
import {
  movePinned,
  movePinnedBefore,
  pinSite,
  pinSiteBefore
} from '../../../bookmarks/global-browser-bookmark-actions'
import { linkBookmarkToTab } from '../../../bookmarks/bookmark-tab-links'
import type { BrowserSidebarModel } from '../../../model/browser-sidebar-model'
import type { BrowserSidebarDragItem } from '../../drag/browser-sidebar-drag'
import { siteForDragItem } from '../../drag/sidebar-drag-site'

/** Where a drop lands: at the end of a folder (null = top level), or just before a row. */
export type PinnedDropPlace =
  | { kind: 'end'; parentId: string | null }
  | { kind: 'before'; id: string }

/** Moves a pinned row, or pins a dragged tab or favorite; a pinned tab stays attached to its row. */
export function dropOnPinned(
  item: BrowserSidebarDragItem,
  place: PinnedDropPlace,
  context: { model: BrowserSidebarModel; bookmarks: GlobalBrowserBookmarks; space: string }
): void {
  const { model, bookmarks, space } = context
  if (item.kind === 'pinned') {
    if (place.kind === 'end') {
      movePinned(space, item.id, { parentId: place.parentId })
    } else {
      movePinnedBefore(space, item.id, place.id)
    }
    return
  }
  const site = siteForDragItem(item, model, bookmarks, space)
  if (!site) {
    return
  }
  const pinnedId =
    place.kind === 'end'
      ? pinSite(space, site, { parentId: place.parentId })
      : pinSiteBefore(space, site, place.id)
  if (pinnedId && item.kind === 'tab') {
    linkBookmarkToTab(pinnedId, item.tabId)
  }
}
