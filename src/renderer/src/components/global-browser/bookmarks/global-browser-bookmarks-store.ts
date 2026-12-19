/**
 * The global Browser's Favorites and Pinned items. Main owns the file; this keeps the working copy,
 * applies pure edits from shared/…/global-browser-bookmarks-tree, and saves after a short pause.
 *
 * Why a standalone store, not AppState: only the global Browser page reads it, so keeping it out
 * of the root store avoids widening every slice contract for one page.
 */
import { create } from 'zustand'
import { createNonSecureContextUuid } from '../../../../../shared/identifiers/non-secure-context-uuid'
import {
  emptyGlobalBrowserBookmarks,
  type GlobalBrowserBookmarks
} from '../../../../../shared/browser/global-browser/bookmarks/global-browser-bookmarks-types'

export type BookmarksStatus = 'loading' | 'ready' | 'read-only' | 'unavailable'

type BookmarksState = {
  status: BookmarksStatus
  bookmarks: GlobalBrowserBookmarks
}

const SAVE_DELAY_MS = 300
const LOAD_RETRY_MS = 1000
const LOAD_ATTEMPTS = 10

export const useGlobalBrowserBookmarks = create<BookmarksState>(() => ({
  status: 'loading',
  bookmarks: emptyGlobalBrowserBookmarks()
}))

let loadStarted = false
let saveTimer: ReturnType<typeof setTimeout> | null = null

async function save(): Promise<void> {
  saveTimer = null
  const api = window.api.globalBrowserBookmarks
  if (!api) {
    return
  }
  const result = await api.write(useGlobalBrowserBookmarks.getState().bookmarks)
  if (!result.ok) {
    console.warn('[global-browser-bookmarks] Save refused:', result.reason)
    if (result.reason === 'read-only') {
      useGlobalBrowserBookmarks.setState({ status: 'read-only' })
    }
  }
}

/** Loads once per window; retries while main has no active Orca profile yet. */
export async function loadGlobalBrowserBookmarks(): Promise<void> {
  if (loadStarted) {
    return
  }
  loadStarted = true
  const api = window.api.globalBrowserBookmarks
  if (!api) {
    useGlobalBrowserBookmarks.setState({ status: 'unavailable' })
    return
  }
  for (let attempt = 0; attempt < LOAD_ATTEMPTS; attempt++) {
    const result = await api.read()
    if (result.kind === 'ok') {
      useGlobalBrowserBookmarks.setState({ status: 'ready', bookmarks: result.bookmarks })
      return
    }
    if (result.kind !== 'unavailable') {
      useGlobalBrowserBookmarks.setState({ status: 'read-only' })
      return
    }
    await new Promise((resolve) => setTimeout(resolve, LOAD_RETRY_MS))
  }
  useGlobalBrowserBookmarks.setState({ status: 'unavailable' })
}

/** Applies one edit; a refused edit returns its input unchanged and saves nothing. */
export function updateGlobalBrowserBookmarks(
  edit: (bookmarks: GlobalBrowserBookmarks) => GlobalBrowserBookmarks
): void {
  const { status, bookmarks } = useGlobalBrowserBookmarks.getState()
  if (status !== 'ready') {
    return
  }
  const next = edit(bookmarks)
  if (next === bookmarks) {
    return
  }
  useGlobalBrowserBookmarks.setState({ bookmarks: next })
  if (saveTimer) {
    clearTimeout(saveTimer)
  }
  saveTimer = setTimeout(() => void save(), SAVE_DELAY_MS)
}

export function newBookmarkId(): string {
  return createNonSecureContextUuid()
}
