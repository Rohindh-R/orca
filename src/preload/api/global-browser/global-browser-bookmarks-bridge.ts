import { ipcRenderer } from 'electron'
import type { GlobalBrowserBookmarksApi } from '../../../shared/browser/global-browser/bookmarks/global-browser-bookmarks-ipc'

export const globalBrowserBookmarksApi: GlobalBrowserBookmarksApi = {
  read: () => ipcRenderer.invoke('globalBrowserBookmarks:read'),
  write: (bookmarks) => ipcRenderer.invoke('globalBrowserBookmarks:write', bookmarks)
}
