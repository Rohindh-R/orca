import { useState } from 'react'
import { openKeyboardContextMenu } from '@/components/right-sidebar/activity-bar/activity-bar-buttons'
import { Trash2 } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { BrowserFavicon } from '@/components/browser-pane/describe-page/browser-favicon'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger
} from '@/components/ui/context-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { browserSpaceKey } from '../../../../../../shared/browser/global-browser/bookmarks/global-browser-bookmarks-types'
import type { BrowserBookmarkLink } from '../../../../../../shared/browser/global-browser/bookmarks/global-browser-bookmarks-types'
import { useGlobalBrowserBookmarks } from '../../bookmarks/global-browser-bookmarks-store'
import { linkBookmarkToTab, openBookmark } from '../../bookmarks/bookmark-tab-links'
import { useBookmarkTabMap } from '../../bookmarks/use-bookmark-tab-map'
import {
  addSiteToFavorites,
  removeSiteFromFavorites
} from '../../bookmarks/global-browser-bookmark-actions'
import type { BrowserSidebarSectionProps } from '../browser-sidebar-sections'
import { sidebarDropTargetProps, startSidebarDrag } from '../drag/browser-sidebar-drag'
import { siteForDragItem } from '../drag/sidebar-drag-site'

function FavoriteTile({
  favorite,
  shownTabId,
  current,
  onOpen
}: {
  favorite: BrowserBookmarkLink
  shownTabId: string | undefined
  current: boolean
  onOpen: () => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <ContextMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <ContextMenuTrigger asChild>
            <button
              type="button"
              draggable
              onDragStart={(event) =>
                startSidebarDrag(event, { kind: 'favorite', id: favorite.id })
              }
              onKeyDown={openKeyboardContextMenu}
              aria-keyshortcuts="Shift+F10"
              aria-label={favorite.title}
              aria-current={current ? 'page' : undefined}
              data-shown-tab-id={shownTabId}
              className={cn(
                'flex h-10 items-center justify-center rounded-lg bg-muted/60 hover:bg-accent',
                current && 'bg-accent ring-1 ring-border'
              )}
              onClick={onOpen}
            >
              <BrowserFavicon
                faviconUrl={favorite.faviconUrl}
                loading={false}
                className="size-5"
                fallbackClassName="text-muted-foreground"
              />
            </button>
          </ContextMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom">{favorite.title}</TooltipContent>
      </Tooltip>
      <ContextMenuContent>
        <ContextMenuItem
          variant="destructive"
          onSelect={() => removeSiteFromFavorites(favorite.id)}
        >
          <Trash2 />
          {t('globalBrowser.favorites.remove', 'Remove from Favorites')}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  )
}

/** Sites shared by every space, as an icon grid; drop a tab or pinned site here to add it. */
export function FavoritesSection({ model }: BrowserSidebarSectionProps): React.JSX.Element | null {
  const t = useTranslate()
  const [over, setOver] = useState(false)
  const status = useGlobalBrowserBookmarks((state) => state.status)
  const bookmarks = useGlobalBrowserBookmarks((state) => state.bookmarks)
  const tabIdByBookmarkId = useBookmarkTabMap(model)
  if (status !== 'ready') {
    return null
  }
  const dropProps = sidebarDropTargetProps((item) => {
    if (item.kind === 'favorite') {
      return
    }
    const site = siteForDragItem(item, model, bookmarks, browserSpaceKey(model.spaceProfileId))
    const favoriteId = site ? addSiteToFavorites(site) : null
    if (favoriteId && item.kind === 'tab') {
      linkBookmarkToTab(favoriteId, item.tabId)
    }
  }, setOver)
  return (
    <section
      aria-label={t('globalBrowser.favorites.label', 'Favorites')}
      data-browser-sidebar-section="favorites"
      className={cn('rounded-lg', over && 'bg-accent/50 ring-1 ring-ring')}
      {...dropProps}
    >
      {bookmarks.favorites.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-2 py-2.5 text-center text-xs text-muted-foreground">
          {t('globalBrowser.favorites.empty', 'Drag a tab here to add a favorite')}
        </p>
      ) : (
        <div className="grid grid-cols-4 gap-1.5">
          {bookmarks.favorites.map((favorite) => (
            <FavoriteTile
              key={favorite.id}
              favorite={favorite}
              shownTabId={tabIdByBookmarkId[favorite.id]}
              current={
                tabIdByBookmarkId[favorite.id] !== undefined &&
                tabIdByBookmarkId[favorite.id] === model.activeTabId
              }
              onOpen={() => openBookmark(favorite, tabIdByBookmarkId[favorite.id], model)}
            />
          ))}
        </div>
      )}
    </section>
  )
}
