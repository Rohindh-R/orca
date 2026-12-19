import { createContext, useContext } from 'react'
import type { GlobalBrowserBookmarks } from '../../../../../../../shared/browser/global-browser/bookmarks/global-browser-bookmarks-types'
import type { BrowserSidebarModel } from '../../../model/browser-sidebar-model'

/** What every pinned row reads; one provider per Pinned section instead of props through each level. */
export type PinnedTreeContextValue = {
  model: BrowserSidebarModel
  bookmarks: GlobalBrowserBookmarks
  space: string
  tabIdByBookmarkId: Record<string, string>
  renamingId: string | null
  setRenamingId: (id: string | null) => void
}

export const PinnedTreeContext = createContext<PinnedTreeContextValue | null>(null)

export function usePinnedTree(): PinnedTreeContextValue {
  const value = useContext(PinnedTreeContext)
  if (!value) {
    throw new Error('Pinned rows must render inside the Pinned section')
  }
  return value
}
