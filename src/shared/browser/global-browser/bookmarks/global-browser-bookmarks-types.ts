/** A saved site: a Favorites tile, or a Pinned row that reopens when clicked. */
export type BrowserBookmarkLink = {
  kind: 'link'
  id: string
  title: string
  url: string
  faviconUrl: string | null
}

export type BrowserBookmarkFolder = {
  kind: 'folder'
  id: string
  title: string
  collapsed: boolean
  children: BrowserBookmarkNode[]
}

export type BrowserBookmarkNode = BrowserBookmarkLink | BrowserBookmarkFolder

export const GLOBAL_BROWSER_BOOKMARKS_VERSION = 1

/** Pinned items belong to a space (a browser profile); Favorites are shared by every space. */
export const DEFAULT_BROWSER_SPACE_KEY = 'default'

export type GlobalBrowserBookmarks = {
  version: typeof GLOBAL_BROWSER_BOOKMARKS_VERSION
  favorites: BrowserBookmarkLink[]
  pinnedBySpace: Record<string, BrowserBookmarkNode[]>
  /** The space the sidebar shows; null is the default profile. */
  activeSpaceProfileId: string | null
}

export function emptyGlobalBrowserBookmarks(): GlobalBrowserBookmarks {
  return {
    version: GLOBAL_BROWSER_BOOKMARKS_VERSION,
    favorites: [],
    pinnedBySpace: {},
    activeSpaceProfileId: null
  }
}

export function browserSpaceKey(profileId: string | null): string {
  return profileId ?? DEFAULT_BROWSER_SPACE_KEY
}
