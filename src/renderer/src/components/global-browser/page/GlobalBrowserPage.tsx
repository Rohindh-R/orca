import { useEffect } from 'react'
import { Globe } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { BrowserSidebar } from '../sidebar/BrowserSidebar'
import {
  useGlobalBrowserActiveTabId,
  useGlobalBrowserModel,
  useGlobalBrowserTabs
} from '../model/use-global-browser-model'
import { GlobalBrowserSlot } from './GlobalBrowserSlot'
import { useGlobalBrowserShortcuts } from './use-global-browser-shortcuts'
import { loadGlobalBrowserBookmarks } from '../bookmarks/global-browser-bookmarks-store'

function EmptyState({ onOpen }: { onOpen: () => void }): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 text-muted-foreground">
      <Globe className="size-8" aria-hidden />
      <p className="text-sm">{t('globalBrowser.empty.title', 'No open tabs')}</p>
      <Button variant="outline" size="sm" onClick={onOpen}>
        {t('globalBrowser.tabs.new', 'New Tab')}
      </Button>
    </div>
  )
}

/** The app rail's Browser page: one browser for the whole app, independent of any workspace. */
export default function GlobalBrowserPage({
  isVisible
}: {
  isVisible: boolean
}): React.JSX.Element {
  const model = useGlobalBrowserModel()
  const browserTabs = useGlobalBrowserTabs()
  useGlobalBrowserShortcuts(model, isVisible)
  const storeActiveTabId = useGlobalBrowserActiveTabId()
  // A tab that is still being created (reopen, restore) is not listed yet; wait for it.
  const activeTabPending =
    storeActiveTabId !== null && !browserTabs.some((tab) => tab.id === storeActiveTabId)
  const fallbackTabId =
    model.activeTabId === null && !activeTabPending ? (model.tabs.at(-1)?.id ?? null) : null
  useEffect(() => {
    // Why: closing by shortcut or moving a tab to another profile can leave the store's active
    // tab in another space; the space still has tabs, so show its newest one.
    if (isVisible && fallbackTabId) {
      model.activateTab(fallbackTabId)
    }
  }, [isVisible, fallbackTabId, model])
  useEffect(() => {
    void loadGlobalBrowserBookmarks()
  }, [])
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-row" data-global-browser-page="">
      <BrowserSidebar model={model} />
      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
        {browserTabs.map((browserTab) => (
          <GlobalBrowserSlot
            key={browserTab.id}
            browserTab={browserTab}
            isActive={browserTab.id === model.activeTabId}
            isPageVisible={isVisible}
          />
        ))}
        {model.activeTabId === null ? <EmptyState onOpen={() => model.openTab()} /> : null}
      </div>
    </div>
  )
}
