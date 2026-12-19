import { Plus, X } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { Button } from '@/components/ui/button'
import { BrowserFavicon } from '@/components/browser-pane/describe-page/browser-favicon'
import type { BrowserSidebarSectionProps } from '../browser-sidebar-sections'
import type { BrowserSidebarTab } from '../../model/browser-sidebar-model'

function TabRow({
  tab,
  current,
  onActivate,
  onClose
}: {
  tab: BrowserSidebarTab
  current: boolean
  onActivate: () => void
  onClose: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const label = tab.title || tab.url || t('globalBrowser.tabs.untitled', 'New Tab')
  return (
    <li
      className={cn(
        'group flex h-8 items-center gap-2 rounded-md pr-1 pl-2 text-[13px] hover:bg-accent',
        current && 'bg-accent'
      )}
      data-current={current ? 'true' : undefined}
    >
      <button
        type="button"
        className="flex min-w-0 flex-1 items-center gap-2 text-left outline-none"
        aria-current={current ? 'page' : undefined}
        onClick={onActivate}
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
          onClick={onClose}
        >
          <X className="size-3.5" />
        </Button>
      </span>
    </li>
  )
}

/** Open tabs, newest last, under a "New Tab" row. */
export function TabsSection({ model }: BrowserSidebarSectionProps): React.JSX.Element {
  const t = useTranslate()
  return (
    <section aria-label={t('globalBrowser.tabs.label', 'Tabs')} className="flex flex-col gap-0.5">
      <button
        type="button"
        className="flex h-8 items-center gap-2 rounded-md px-2 text-[13px] text-muted-foreground hover:bg-accent hover:text-foreground"
        onClick={() => model.openTab()}
      >
        <Plus className="size-4" aria-hidden />
        {t('globalBrowser.tabs.new', 'New Tab')}
      </button>
      <ul className="flex flex-col gap-0.5">
        {model.tabs.map((tab) => (
          <TabRow
            key={tab.id}
            tab={tab}
            current={tab.id === model.activeTabId}
            onActivate={() => model.activateTab(tab.id)}
            onClose={() => model.closeTab(tab.id)}
          />
        ))}
      </ul>
    </section>
  )
}
