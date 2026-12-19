import { useEffect } from 'react'
import { Globe } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { BrowserSidebar } from '../sidebar/BrowserSidebar'
import { useGlobalBrowserModel, useGlobalBrowserTabs } from '../model/use-global-browser-model'
import { GlobalBrowserSlot } from './GlobalBrowserSlot'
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
  useEffect(() => {
    void loadGlobalBrowserBookmarks()
  }, [])
  const browserTabs = useGlobalBrowserTabs()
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
