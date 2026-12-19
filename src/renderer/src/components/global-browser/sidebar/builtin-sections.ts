import { registerBrowserSidebarSection } from './browser-sidebar-sections'
import { FavoritesSection } from './sections/FavoritesSection'
import { PinnedSection } from './sections/pinned/PinnedSection'
import { SpacesSection } from './sections/SpacesSection'
import { TabsSection } from './sections/TabsSection'

let registered = false

/** Registers Orca's own sections once; contributors register theirs the same way. */
export function registerBuiltinBrowserSidebarSections(): void {
  if (registered) {
    return
  }
  registered = true
  registerBrowserSidebarSection({
    id: 'orca.favorites',
    placement: 'top',
    order: 100,
    Component: FavoritesSection
  })
  registerBrowserSidebarSection({
    id: 'orca.pinned',
    placement: 'list',
    order: 50,
    Component: PinnedSection
  })
  registerBrowserSidebarSection({
    id: 'orca.tabs',
    placement: 'list',
    order: 100,
    Component: TabsSection
  })
  registerBrowserSidebarSection({
    id: 'orca.spaces',
    placement: 'footer',
    order: 100,
    Component: SpacesSection
  })
}
