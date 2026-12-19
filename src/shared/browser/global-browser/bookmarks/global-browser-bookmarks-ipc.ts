import type { GlobalBrowserBookmarks } from './global-browser-bookmarks-types'

export const GLOBAL_BROWSER_BOOKMARKS_IPC_CHANNELS = [
  'globalBrowserBookmarks:read',
  'globalBrowserBookmarks:write'
] as const

export type GlobalBrowserBookmarksReadResult =
  | { kind: 'ok'; bookmarks: GlobalBrowserBookmarks }
  /** Saved by a newer Orca; shown nothing and never overwritten by this build. */
  | { kind: 'newer'; version: number }
  /** Damaged on disk; left untouched so it can be recovered by hand. */
  | { kind: 'unreadable' }
  /** No Orca profile is active yet. */
  | { kind: 'unavailable' }

export type GlobalBrowserBookmarksWriteResult =
  | { ok: true }
  | { ok: false; reason: 'read-only' | 'invalid' }

export type GlobalBrowserBookmarksApi = {
  read: () => Promise<GlobalBrowserBookmarksReadResult>
  write: (bookmarks: GlobalBrowserBookmarks) => Promise<GlobalBrowserBookmarksWriteResult>
}
