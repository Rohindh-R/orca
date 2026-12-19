import type { IpcHandleRegistrar } from './lazy-ipc-handle-group'
import { isTrustedBrowserRenderer } from './browser/browser-renderer-trust'
import {
  readGlobalBrowserBookmarks,
  writeGlobalBrowserBookmarks
} from '../browser/global-browser/global-browser-bookmarks-store'

/** The global Browser's Favorites and Pinned items; only Orca's own windows may read or change them. */
export function registerGlobalBrowserBookmarksHandlers(registrar: IpcHandleRegistrar): void {
  registrar.handle('globalBrowserBookmarks:read', async (event) =>
    isTrustedBrowserRenderer(event.sender) ? readGlobalBrowserBookmarks() : { kind: 'unavailable' }
  )
  registrar.handle('globalBrowserBookmarks:write', async (event, bookmarks: unknown) =>
    isTrustedBrowserRenderer(event.sender)
      ? writeGlobalBrowserBookmarks(bookmarks)
      : { ok: false, reason: 'read-only' }
  )
}
