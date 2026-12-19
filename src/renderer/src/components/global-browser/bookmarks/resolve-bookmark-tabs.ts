type Entry = { id: string; url: string }

/**
 * Which open tab each bookmark shows. A tab the bookmark opened wins; otherwise the first unclaimed
 * tab on the same URL, so tabs restored after a restart rejoin their pinned rows. A tab belongs to
 * at most one bookmark.
 */
export function resolveBookmarkTabs(
  bookmarks: readonly Entry[],
  tabs: readonly Entry[],
  openedTabIdByBookmarkId: Readonly<Record<string, string>>
): Record<string, string> {
  const openTabIds = new Set(tabs.map((tab) => tab.id))
  const claimed = new Set<string>()
  const result: Record<string, string> = {}
  for (const bookmark of bookmarks) {
    const opened = openedTabIdByBookmarkId[bookmark.id]
    if (opened && openTabIds.has(opened) && !claimed.has(opened)) {
      result[bookmark.id] = opened
      claimed.add(opened)
    }
  }
  for (const bookmark of bookmarks) {
    if (result[bookmark.id]) {
      continue
    }
    const match = tabs.find((tab) => tab.url === bookmark.url && !claimed.has(tab.id))
    if (match) {
      result[bookmark.id] = match.id
      claimed.add(match.id)
    }
  }
  return result
}
