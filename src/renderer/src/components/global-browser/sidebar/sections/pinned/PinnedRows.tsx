import { useState } from 'react'
import { openKeyboardContextMenu } from '@/components/right-sidebar/activity-bar/activity-bar-buttons'
import { ChevronRight, Folder, FolderPlus, Pencil, Star, Trash2, X } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { Button } from '@/components/ui/button'
import { BrowserFavicon } from '@/components/browser-pane/describe-page/browser-favicon'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger
} from '@/components/ui/context-menu'
import type {
  BrowserBookmarkFolder,
  BrowserBookmarkLink,
  BrowserBookmarkNode
} from '../../../../../../../shared/browser/global-browser/bookmarks/global-browser-bookmarks-types'
import {
  addSiteToFavorites,
  createPinnedFolder,
  renamePinned,
  setFolderCollapsed,
  unpinNode
} from '../../../bookmarks/global-browser-bookmark-actions'
import { openBookmark, unlinkBookmark } from '../../../bookmarks/bookmark-tab-links'
import { sidebarDropTargetProps, startSidebarDrag } from '../../drag/browser-sidebar-drag'
import { dropOnPinned, type PinnedDropPlace } from './pinned-drop'
import { usePinnedTree } from './pinned-tree-context'
import { PinnedRename } from './PinnedRename'

const ROW = 'group flex h-8 items-center gap-2 rounded-md pr-1 text-[13px] hover:bg-accent'
const indent = (depth: number): React.CSSProperties => ({ paddingLeft: 8 + depth * 14 })

function useRowDrop(place: PinnedDropPlace): {
  over: boolean
  dropProps: ReturnType<typeof sidebarDropTargetProps>
} {
  const tree = usePinnedTree()
  const [over, setOver] = useState(false)
  const dropProps = sidebarDropTargetProps((item) => dropOnPinned(item, place, tree), setOver)
  return { over, dropProps }
}

function finishRename(space: string, id: string, setRenamingId: (id: null) => void) {
  return (title: string | null): void => {
    if (title !== null) {
      renamePinned(space, id, title)
    }
    setRenamingId(null)
  }
}

function PinnedLinkRow({
  link,
  depth
}: {
  link: BrowserBookmarkLink
  depth: number
}): React.JSX.Element {
  const t = useTranslate()
  const { model, space, tabIdByBookmarkId, renamingId, setRenamingId } = usePinnedTree()
  const { over, dropProps } = useRowDrop({ kind: 'before', id: link.id })
  const linkedTabId = tabIdByBookmarkId[link.id]
  const openTab = model.tabs.find((tab) => tab.id === linkedTabId) ?? null
  const current = openTab !== null && openTab.id === model.activeTabId
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <li
          className={cn(ROW, current && 'bg-accent', over && 'shadow-[inset_0_2px_0_var(--ring)]')}
          style={indent(depth)}
          data-pinned-id={link.id}
          data-shown-tab-id={openTab?.id}
          {...dropProps}
        >
          {renamingId === link.id ? (
            <PinnedRename
              initial={link.title}
              onDone={finishRename(space, link.id, setRenamingId)}
            />
          ) : (
            <button
              type="button"
              draggable
              onKeyDown={openKeyboardContextMenu}
              aria-keyshortcuts="Shift+F10"
              onDragStart={(event) => startSidebarDrag(event, { kind: 'pinned', id: link.id })}
              className="flex min-w-0 flex-1 items-center gap-2 text-left outline-none"
              aria-current={current ? 'page' : undefined}
              onClick={() => openBookmark(link, linkedTabId, model)}
            >
              <BrowserFavicon
                faviconUrl={openTab?.faviconUrl ?? link.faviconUrl}
                loading={openTab?.loading ?? false}
                className="size-4"
                fallbackClassName="text-muted-foreground"
              />
              <span className={cn('truncate', !openTab && 'text-muted-foreground')}>
                {link.title}
              </span>
            </button>
          )}
          {openTab ? (
            <span className="flex shrink-0 can-hover:opacity-0 can-hover:group-hover:opacity-100 focus-within:opacity-100">
              <Button
                variant="ghost-inset"
                size="icon-xs"
                aria-label={t('globalBrowser.pinned.closeTab', 'Close tab, keep pinned')}
                onClick={() => {
                  model.closeTab(openTab.id)
                  unlinkBookmark(link.id)
                }}
              >
                <X className="size-3.5" />
              </Button>
            </span>
          ) : null}
        </li>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem onSelect={() => setRenamingId(link.id)}>
          <Pencil />
          {t('globalBrowser.pinned.rename', 'Rename')}
        </ContextMenuItem>
        <ContextMenuItem onSelect={() => addSiteToFavorites(link)}>
          <Star />
          {t('globalBrowser.tabs.addFavorite', 'Add to Favorites')}
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem
          variant="destructive"
          onSelect={() => {
            unpinNode(space, link.id)
            unlinkBookmark(link.id)
          }}
        >
          <Trash2 />
          {t('globalBrowser.pinned.unpin', 'Unpin')}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  )
}

function PinnedFolderRow({
  folder,
  depth
}: {
  folder: BrowserBookmarkFolder
  depth: number
}): React.JSX.Element {
  const t = useTranslate()
  const { space, renamingId, setRenamingId } = usePinnedTree()
  const { over, dropProps } = useRowDrop({ kind: 'end', parentId: folder.id })
  const toggle = (): void => setFolderCollapsed(space, folder.id, !folder.collapsed)
  return (
    <li className="flex flex-col">
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <div
            className={cn(ROW, over && 'bg-accent/60 ring-1 ring-ring')}
            style={indent(depth)}
            data-pinned-id={folder.id}
            {...dropProps}
          >
            {renamingId === folder.id ? (
              <>
                <Folder className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <PinnedRename
                  initial={folder.title}
                  onDone={finishRename(space, folder.id, setRenamingId)}
                />
              </>
            ) : (
              <button
                type="button"
                draggable
                onKeyDown={openKeyboardContextMenu}
                aria-keyshortcuts="Shift+F10"
                onDragStart={(event) => startSidebarDrag(event, { kind: 'pinned', id: folder.id })}
                className="flex min-w-0 flex-1 items-center gap-1.5 text-left outline-none"
                aria-expanded={!folder.collapsed}
                onClick={toggle}
              >
                <ChevronRight
                  className={cn(
                    'size-3.5 shrink-0 text-muted-foreground',
                    !folder.collapsed && 'rotate-90'
                  )}
                  aria-hidden
                />
                <Folder className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="truncate">{folder.title}</span>
              </button>
            )}
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem onSelect={() => setRenamingId(folder.id)}>
            <Pencil />
            {t('globalBrowser.pinned.rename', 'Rename')}
          </ContextMenuItem>
          <ContextMenuItem
            onSelect={() =>
              setRenamingId(
                createPinnedFolder(
                  space,
                  t('globalBrowser.pinned.newFolderName', 'New Folder'),
                  folder.id
                )
              )
            }
          >
            <FolderPlus />
            {t('globalBrowser.pinned.newFolder', 'New Folder')}
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem variant="destructive" onSelect={() => unpinNode(space, folder.id)}>
            <Trash2 />
            {t('globalBrowser.pinned.deleteFolder', 'Delete Folder')}
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      {folder.collapsed ? (
        <OpenLinksInCollapsedFolder folder={folder} depth={depth + 1} />
      ) : (
        <PinnedNodes nodes={folder.children} depth={depth + 1} />
      )}
    </li>
  )
}

function collectOpenLinks(
  nodes: readonly BrowserBookmarkNode[],
  tabIdByBookmarkId: Record<string, string>,
  into: BrowserBookmarkLink[]
): BrowserBookmarkLink[] {
  for (const node of nodes) {
    if (node.kind === 'folder') {
      collectOpenLinks(node.children, tabIdByBookmarkId, into)
    } else if (tabIdByBookmarkId[node.id]) {
      into.push(node)
    }
  }
  return into
}

/** Arc-style: a collapsed folder still shows its sites that have an open tab, so no tab is hidden. */
function OpenLinksInCollapsedFolder({
  folder,
  depth
}: {
  folder: BrowserBookmarkFolder
  depth: number
}): React.JSX.Element | null {
  const { tabIdByBookmarkId } = usePinnedTree()
  const open = collectOpenLinks(folder.children, tabIdByBookmarkId, [])
  if (open.length === 0) {
    return null
  }
  return (
    <ul className="flex flex-col gap-0.5">
      {open.map((link) => (
        <PinnedLinkRow key={link.id} link={link} depth={depth} />
      ))}
    </ul>
  )
}

export function PinnedNodes({
  nodes,
  depth
}: {
  nodes: readonly BrowserBookmarkNode[]
  depth: number
}): React.JSX.Element {
  return (
    <ul className="flex flex-col gap-0.5">
      {nodes.map((node) =>
        node.kind === 'folder' ? (
          <PinnedFolderRow key={node.id} folder={node} depth={depth} />
        ) : (
          <PinnedLinkRow key={node.id} link={node} depth={depth} />
        )
      )}
    </ul>
  )
}
