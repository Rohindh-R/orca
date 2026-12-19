import { useMemo, useState } from 'react'
import { FolderPlus } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { Button } from '@/components/ui/button'
import { browserSpaceKey } from '../../../../../../../shared/browser/global-browser/bookmarks/global-browser-bookmarks-types'
import { useGlobalBrowserBookmarks } from '../../../bookmarks/global-browser-bookmarks-store'
import { useBookmarkTabMap } from '../../../bookmarks/use-bookmark-tab-map'
import { createPinnedFolder } from '../../../bookmarks/global-browser-bookmark-actions'
import type { BrowserSidebarSectionProps } from '../../browser-sidebar-sections'
import { sidebarDropTargetProps } from '../../drag/browser-sidebar-drag'
import { dropOnPinned } from './pinned-drop'
import { PinnedTreeContext, type PinnedTreeContextValue } from './pinned-tree-context'
import { PinnedNodes } from './PinnedRows'

/** The active space's pinned sites and folders; drop a tab here to pin it. */
export function PinnedSection({ model }: BrowserSidebarSectionProps): React.JSX.Element | null {
  const t = useTranslate()
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [over, setOver] = useState(false)
  const status = useGlobalBrowserBookmarks((state) => state.status)
  const bookmarks = useGlobalBrowserBookmarks((state) => state.bookmarks)
  const tabIdByBookmarkId = useBookmarkTabMap(model)
  const space = browserSpaceKey(model.spaceProfileId)
  const tree = useMemo<PinnedTreeContextValue>(
    () => ({ model, bookmarks, space, tabIdByBookmarkId, renamingId, setRenamingId }),
    [model, bookmarks, space, tabIdByBookmarkId, renamingId]
  )
  if (status === 'read-only') {
    return (
      <p
        className="rounded-md border border-dashed border-border px-2 py-2 text-xs text-muted-foreground"
        data-browser-sidebar-section="pinned-read-only"
      >
        {t(
          'globalBrowser.pinned.readOnly',
          'Saved favorites and pinned sites could not be read, so they are hidden and left unchanged.'
        )}
      </p>
    )
  }
  if (status !== 'ready') {
    return null
  }
  const nodes = bookmarks.pinnedBySpace[space] ?? []
  const dropProps = sidebarDropTargetProps(
    (item) => dropOnPinned(item, { kind: 'end', parentId: null }, tree),
    setOver
  )
  return (
    <PinnedTreeContext.Provider value={tree}>
      <section
        aria-label={t('globalBrowser.pinned.label', 'Pinned')}
        data-browser-sidebar-section="pinned"
        className={cn('flex flex-col gap-0.5 rounded-md', over && 'bg-accent/40')}
        {...dropProps}
      >
        <div className="group flex h-6 items-center justify-between pl-2 text-xs font-medium text-muted-foreground">
          {t('globalBrowser.pinned.label', 'Pinned')}
          <span className="flex can-hover:opacity-0 can-hover:group-hover:opacity-100 focus-within:opacity-100">
            <Button
              variant="ghost-inset"
              size="icon-xs"
              aria-label={t('globalBrowser.pinned.newFolder', 'New Folder')}
              onClick={() =>
                setRenamingId(
                  createPinnedFolder(space, t('globalBrowser.pinned.newFolderName', 'New Folder'))
                )
              }
            >
              <FolderPlus className="size-3.5" />
            </Button>
          </span>
        </div>
        {nodes.length === 0 ? (
          <p className="rounded-md border border-dashed border-border px-2 py-2 text-xs text-muted-foreground">
            {t('globalBrowser.pinned.empty', 'Drag tabs here to pin them')}
          </p>
        ) : (
          <PinnedNodes nodes={nodes} depth={0} />
        )}
      </section>
    </PinnedTreeContext.Provider>
  )
}
