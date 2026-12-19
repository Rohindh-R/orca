/**
 * The global Browser's Favorites and Pinned items. Main owns the file; this keeps the working copy,
 * applies pure edits from shared/…/global-browser-bookmarks-tree, and saves each change in order.
 *
 * Why a standalone store, not AppState: only the global Browser page reads it, so keeping it out
 * of the root store avoids widening every slice contract for one page.
 */
import { create } from 'zustand'
import { createNonSecureContextUuid } from '../../../../../shared/identifiers/non-secure-context-uuid'
import { parseGlobalBrowserBookmarks } from '../../../../../shared/browser/global-browser/bookmarks/global-browser-bookmarks-schema'
import {
  emptyGlobalBrowserBookmarks,
  type GlobalBrowserBookmarks
} from '../../../../../shared/browser/global-browser/bookmarks/global-browser-bookmarks-types'

/** read-only: the saved file is damaged or from a newer Orca; it is shown as empty and never written. */
export type BookmarksStatus = 'loading' | 'ready' | 'read-only' | 'unavailable'

type BookmarksState = {
  status: BookmarksStatus
  bookmarks: GlobalBrowserBookmarks
}

const LOAD_RETRY_MS = 1000
const LOAD_ATTEMPTS = 10

export const useGlobalBrowserBookmarks = create<BookmarksState>(() => ({
  status: 'loading',
  bookmarks: emptyGlobalBrowserBookmarks()
}))

let loadStarted = false
// Why: each change is written as soon as it is made, so a quit right after an edit keeps it;
// chaining keeps the file in edit order.
let saving: Promise<void> = Promise.resolve()

async function save(bookmarks: GlobalBrowserBookmarks): Promise<void> {
  const api = window.api.globalBrowserBookmarks
  if (!api) {
    return
  }
  const result = await api.write(bookmarks)
  if (!result.ok) {
    console.warn('[global-browser-bookmarks] Save refused:', result.reason)
    useGlobalBrowserBookmarks.setState({ status: 'read-only' })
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

/**
 * Applies one edit and saves it. Returns false when nothing changed: the edit refused, the
 * result breaks a limit main would reject, or the saved file can't be written.
 */
export function updateGlobalBrowserBookmarks(
  edit: (bookmarks: GlobalBrowserBookmarks) => GlobalBrowserBookmarks
): boolean {
  const { status, bookmarks } = useGlobalBrowserBookmarks.getState()
  if (status !== 'ready') {
    return false
  }
  const next = edit(bookmarks)
  if (next === bookmarks) {
    return false
  }
  // Why: main checks every write with the same rules; one rejected document would make every
  // later save fail too, so a change that main would refuse never enters the working copy.
  if (parseGlobalBrowserBookmarks(next).kind !== 'ok') {
    console.warn('[global-browser-bookmarks] Refused a change outside the saved-file limits')
    return false
  }
  useGlobalBrowserBookmarks.setState({ bookmarks: next })
  saving = saving.then(() => save(next))
  return true
}

/** Picks the space; saved with the bookmarks when they can be written, kept for this session otherwise. */
export function setGlobalBrowserActiveSpace(profileId: string | null): void {
  const { bookmarks } = useGlobalBrowserBookmarks.getState()
  if (bookmarks.activeSpaceProfileId === profileId) {
    return
  }
  const next = { ...bookmarks, activeSpaceProfileId: profileId }
  if (!updateGlobalBrowserBookmarks(() => next)) {
    useGlobalBrowserBookmarks.setState({ bookmarks: next })
  }
}

export function newBookmarkId(): string {
  return createNonSecureContextUuid()
}
