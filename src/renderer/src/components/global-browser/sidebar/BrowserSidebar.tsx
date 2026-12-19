import { useTranslate } from '@/i18n/use-translate'
import type { BrowserSidebarModel } from '../model/browser-sidebar-model'
import {
  useBrowserSidebarSections,
  type BrowserSidebarPlacement,
  type BrowserSidebarSection
} from './browser-sidebar-sections'
import { registerBuiltinBrowserSidebarSections } from './builtin-sections'

registerBuiltinBrowserSidebarSections()

function SectionsAt({
  sections,
  placement,
  model
}: {
  sections: readonly BrowserSidebarSection[]
  placement: BrowserSidebarPlacement
  model: BrowserSidebarModel
}): React.JSX.Element[] {
  return sections
    .filter((section) => section.placement === placement)
    .map(({ id, Component }) => <Component key={id} model={model} />)
}

/** The vertical browser sidebar: renders whatever sections are registered, in order. */
export function BrowserSidebar({ model }: { model: BrowserSidebarModel }): React.JSX.Element {
  const t = useTranslate()
  const sections = useBrowserSidebarSections()
  return (
    <nav
      aria-label={t('globalBrowser.sidebar.label', 'Browser sidebar')}
      className="flex h-full w-60 shrink-0 flex-col border-r border-border"
    >
      <div className="flex shrink-0 flex-col gap-2 p-2">
        <SectionsAt sections={sections} placement="top" model={model} />
      </div>
      <div className="scrollbar-sleek flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-2 pb-2">
        <SectionsAt sections={sections} placement="list" model={model} />
      </div>
      <div className="flex shrink-0 flex-col border-t border-border p-2 empty:hidden">
        <SectionsAt sections={sections} placement="footer" model={model} />
      </div>
    </nav>
  )
}
