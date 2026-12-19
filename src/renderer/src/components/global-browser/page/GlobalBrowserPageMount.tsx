import { Suspense, useEffect, useState } from 'react'
import { useAppStore } from '@/store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { shouldShowBrowserRailPage } from '@/components/app-rail/browser-rail-page-visibility'
import { lazyWithRetry as lazy } from '@/app-shell/startup/lazy-with-retry'
import {
  useBrowserGuestPaintRetention,
  useWorktreeBrowserPageIds
} from '@/components/browser-pane/host-guest/retention/browser-guest-paint-retention'
import { GLOBAL_BROWSER_WORKTREE_ID } from '../../../../../shared/workspace/identity/global-browser-workspace-id'

const GlobalBrowserPage = lazy(() => import('./GlobalBrowserPage'))

/**
 * Mounts the global Browser on first visit and keeps it mounted: unmounting would destroy every
 * tab's webview. While hidden it leaves layout like the workspace workbench does.
 */
export function GlobalBrowserPageMount({
  isVisible
}: {
  isVisible: boolean
}): React.JSX.Element | null {
  const [hasOpened, setHasOpened] = useState(isVisible)
  const settingsLoaded = useAppStoreKey('settings', (settings) => settings !== null)
  const enabled = useAppStoreKey('settings', (settings) => shouldShowBrowserRailPage(settings))
  useEffect(() => {
    // Why: a session saved on the Browser page can restore after the button was turned off, which
    // would leave a page the rail offers no way back from.
    if (isVisible && settingsLoaded && !enabled) {
      useAppStore.getState().closeGlobalBrowser()
    }
  }, [isVisible, settingsLoaded, enabled])
  if (isVisible && !hasOpened) {
    setHasOpened(true)
  }
  // Why: shared paint retention skips global pages, so this host keeps its own hidden guests painting.
  const retainGuestPaint = useBrowserGuestPaintRetention(
    useWorktreeBrowserPageIds(GLOBAL_BROWSER_WORKTREE_ID, hasOpened && !isVisible)
  )
  if (!hasOpened) {
    return null
  }
  return (
    <div
      className={
        isVisible
          ? 'flex flex-1 min-w-0 min-h-0'
          : retainGuestPaint
            ? 'absolute inset-0 flex opacity-0 pointer-events-none'
            : 'hidden flex-1 min-w-0 min-h-0'
      }
      inert={!isVisible}
      aria-hidden={!isVisible}
      data-global-browser-container=""
    >
      <Suspense fallback={null}>
        <GlobalBrowserPage isVisible={isVisible} />
      </Suspense>
    </div>
  )
}
