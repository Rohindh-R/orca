import { registerBrowserSidebarSection } from './browser-sidebar-sections'
import { TabsSection } from './sections/TabsSection'

let registered = false

/** Registers Orca's own sections once; contributors register theirs the same way. */
export function registerBuiltinBrowserSidebarSections(): void {
  if (registered) {
    return
  }
  registered = true
  registerBrowserSidebarSection({
    id: 'orca.tabs',
    placement: 'list',
    order: 100,
    Component: TabsSection
  })
}
