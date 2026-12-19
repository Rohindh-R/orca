import {
  addFavorite,
  addPinnedNode,
  locateBookmarkNode,
  makeBookmarkFolder,
  makeBookmarkLink,
  movePinnedNode,
  movePinnedNodeBefore,
  removeFavorite,
  removePinnedNode,
  renamePinnedNode,
  setPinnedFolderCollapsed
} from '../../../../../shared/browser/global-browser/bookmarks/global-browser-bookmarks-tree'
import { newBookmarkId, updateGlobalBrowserBookmarks } from './global-browser-bookmarks-store'

/** What a tab or bookmark offers when it is saved somewhere new. */
export type SavableSite = { title: string; url: string; faviconUrl: string | null }

/** Where a drop or an add lands in a space's pinned tree. */
export type PinnedTarget = { parentId: string | null; index?: number }

/** Returns the new favorite's id, or null when the site can't be saved. */
export function addSiteToFavorites(site: SavableSite): string | null {
  const link = makeBookmarkLink(newBookmarkId(), site.title, site.url, site.faviconUrl)
  if (!link) {
    return null
  }
  const added = updateGlobalBrowserBookmarks((doc) => addFavorite(doc, link))
  return added ? link.id : null
}

export function removeSiteFromFavorites(id: string): void {
  updateGlobalBrowserBookmarks((doc) => removeFavorite(doc, id))
}

/** Returns the new pinned link's id, or null when the site can't be saved. */
export function pinSite(
  space: string,
  site: SavableSite,
  target: PinnedTarget = { parentId: null }
): string | null {
  const link = makeBookmarkLink(newBookmarkId(), site.title, site.url, site.faviconUrl)
  if (!link) {
    return null
  }
  const added = updateGlobalBrowserBookmarks((doc) =>
    addPinnedNode(doc, space, link, target.parentId, target.index)
  )
  return added ? link.id : null
}

/** Returns the new folder's id so the caller can start renaming it; null when refused. */
export function createPinnedFolder(
  space: string,
  title: string,
  parentId: string | null = null
): string | null {
  const folder = makeBookmarkFolder(newBookmarkId(), title)
  const added = updateGlobalBrowserBookmarks((doc) => addPinnedNode(doc, space, folder, parentId))
  return added ? folder.id : null
}

export function unpinNode(space: string, id: string): void {
  updateGlobalBrowserBookmarks((doc) => removePinnedNode(doc, space, id))
}

export function renamePinned(space: string, id: string, title: string): void {
  updateGlobalBrowserBookmarks((doc) => renamePinnedNode(doc, space, id, title))
}

export function setFolderCollapsed(space: string, id: string, collapsed: boolean): void {
  updateGlobalBrowserBookmarks((doc) => setPinnedFolderCollapsed(doc, space, id, collapsed))
}

export function movePinned(space: string, id: string, target: PinnedTarget): void {
  updateGlobalBrowserBookmarks((doc) =>
    movePinnedNode(doc, space, id, target.parentId, target.index)
  )
}

/** Drops a pinned node just before another, in that node's folder. */
export function movePinnedBefore(space: string, id: string, beforeId: string): void {
  updateGlobalBrowserBookmarks((doc) => movePinnedNodeBefore(doc, space, id, beforeId))
}

/** Pins a site just before an existing pinned node, in that node's folder; returns the new id. */
export function pinSiteBefore(space: string, site: SavableSite, beforeId: string): string | null {
  const link = makeBookmarkLink(newBookmarkId(), site.title, site.url, site.faviconUrl)
  if (!link) {
    return null
  }
  const added = updateGlobalBrowserBookmarks((doc) => {
    const target = locateBookmarkNode(doc.pinnedBySpace[space] ?? [], beforeId)
    return target ? addPinnedNode(doc, space, link, target.parentId, target.index) : doc
  })
  return added ? link.id : null
}
