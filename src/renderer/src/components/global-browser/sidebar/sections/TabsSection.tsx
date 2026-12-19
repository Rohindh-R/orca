import { useMemo } from 'react'
import { openKeyboardContextMenu } from '@/components/right-sidebar/activity-bar/activity-bar-buttons'
import { Pin, Plus, Star, X } from 'lucide-react'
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
import { browserSpaceKey } from '../../../../../../shared/browser/global-browser/bookmarks/global-browser-bookmarks-types'
import { isSavableBookmarkUrl } from '../../../../../../shared/browser/global-browser/bookmarks/global-browser-bookmarks-schema'
import type { BrowserSidebarSectionProps } from '../browser-sidebar-sections'
import type { BrowserSidebarModel, BrowserSidebarTab } from '../../model/browser-sidebar-model'
import { useGlobalBrowserBookmarks } from '../../bookmarks/global-browser-bookmarks-store'
import { linkBookmarkToTab } from '../../bookmarks/bookmark-tab-links'
import { useBookmarkTabMap } from '../../bookmarks/use-bookmark-tab-map'
import { addSiteToFavorites, pinSite } from '../../bookmarks/global-browser-bookmark-actions'
import { startSidebarDrag } from '../drag/browser-sidebar-drag'

function TabMenu({
  tab,
  model,
  canSave
}: {
  tab: BrowserSidebarTab
  model: BrowserSidebarModel
  canSave: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const site = { title: tab.title, url: tab.url, faviconUrl: tab.faviconUrl }
  return (
    <ContextMenuContent>
      <ContextMenuItem
        disabled={!canSave}
        onSelect={() => {
          const pinnedId = pinSite(browserSpaceKey(model.spaceProfileId), site)
          if (pinnedId) {
            linkBookmarkToTab(pinnedId, tab.id)
          }
        }}
      >
        <Pin />
        {t('globalBrowser.tabs.pin', 'Pin Tab')}
      </ContextMenuItem>
      <ContextMenuItem
        disabled={!canSave}
        onSelect={() => {
          const favoriteId = addSiteToFavorites(site)
          if (favoriteId) {
            linkBookmarkToTab(favoriteId, tab.id)
          }
        }}
      >
        <Star />
        {t('globalBrowser.tabs.addFavorite', 'Add to Favorites')}
      </ContextMenuItem>
      <ContextMenuSeparator />
      <ContextMenuItem onSelect={() => model.closeTab(tab.id)}>
        <X />
        {t('globalBrowser.tabs.close', 'Close tab')}
      </ContextMenuItem>
    </ContextMenuContent>
  )
}

function TabRow({
  tab,
  current,
  model,
  canSave
}: {
  tab: BrowserSidebarTab
  current: boolean
  model: BrowserSidebarModel
  canSave: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const label = tab.title || tab.url || t('globalBrowser.tabs.untitled', 'New Tab')
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <li
          className={cn(
            'group flex h-8 items-center gap-2 rounded-md pr-1 pl-2 text-[13px] hover:bg-accent',
            current && 'bg-accent'
          )}
          data-current={current ? 'true' : undefined}
          data-tab-id={tab.id}
        >
          <button
            type="button"
            draggable
            onKeyDown={openKeyboardContextMenu}
            aria-keyshortcuts="Shift+F10"
            onDragStart={(event) => startSidebarDrag(event, { kind: 'tab', tabId: tab.id })}
            className="flex min-w-0 flex-1 items-center gap-2 text-left outline-none"
            aria-current={current ? 'page' : undefined}
            onClick={() => model.activateTab(tab.id)}
          >
            <BrowserFavicon
              faviconUrl={tab.faviconUrl}
              loading={tab.loading}
              className="size-4"
              fallbackClassName="text-muted-foreground"
            />
            <span className="truncate">{label}</span>
          </button>
          {/* Revealed on row hover; focus-within keeps it visible for keyboard users. */}
          <span className="flex shrink-0 can-hover:opacity-0 can-hover:group-hover:opacity-100 focus-within:opacity-100">
            <Button
              variant="ghost-inset"
              size="icon-xs"
              aria-label={t('globalBrowser.tabs.close', 'Close tab')}
              onClick={() => model.closeTab(tab.id)}
            >
              <X className="size-3.5" />
            </Button>
          </span>
        </li>
      </ContextMenuTrigger>
      <TabMenu tab={tab} model={model} canSave={canSave} />
    </ContextMenu>
  )
}

/** Open tabs not shown by a pinned site or favorite, newest last, under a "New Tab" row. */
export function TabsSection({ model }: BrowserSidebarSectionProps): React.JSX.Element {
  const t = useTranslate()
  const ready = useGlobalBrowserBookmarks((state) => state.status === 'ready')
  const tabIdByBookmarkId = useBookmarkTabMap(model)
  const looseTabs = useMemo(() => {
    const shownByBookmark = new Set(Object.values(tabIdByBookmarkId))
    return model.tabs.filter((tab) => !shownByBookmark.has(tab.id))
  }, [model.tabs, tabIdByBookmarkId])
  return (
    <section
      aria-label={t('globalBrowser.tabs.label', 'Tabs')}
      data-browser-sidebar-section="tabs"
      className="flex flex-col gap-0.5 border-t border-border pt-2"
    >
      <button
        type="button"
        className="flex h-8 items-center gap-2 rounded-md px-2 text-[13px] text-muted-foreground hover:bg-accent hover:text-foreground"
        onClick={() => model.openTab()}
      >
        <Plus className="size-4" aria-hidden />
        {t('globalBrowser.tabs.new', 'New Tab')}
      </button>
      <ul className="flex flex-col gap-0.5">
        {looseTabs.map((tab) => (
          <TabRow
            key={tab.id}
            tab={tab}
            current={tab.id === model.activeTabId}
            model={model}
            canSave={ready && isSavableBookmarkUrl(tab.url)}
          />
        ))}
      </ul>
    </section>
  )
}
