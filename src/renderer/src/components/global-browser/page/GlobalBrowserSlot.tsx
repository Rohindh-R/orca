import { memo, useCallback } from 'react'
import type { BrowserWorkspace } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import {
  listBrowserPageViewportIdsInSlot,
  registerBrowserOverlaySlotViewport
} from '@/components/browser-pane/host-guest/viewport/browser-page-viewport'
import { replacePersistentWebview } from '@/components/browser-pane/host-guest/browser-webview-disposal'
import { useBrowserGuestPaintRetention } from '@/components/browser-pane/host-guest/retention/browser-guest-paint-retention'
import { useAnyBrowserPageMountAdmission } from '@/components/browser-pane/host-guest/retention/browser-page-mount-admission'
import BrowserPane from '@/components/browser-pane/assemble-chrome/browser-workspace-pane'
import { DeferredBrowserContent } from '@/components/browser-pane/assemble-chrome/DeferredBrowserContent'
import { BrowserExtensionSidePanelDock } from '@/components/browser-pane/extension-side-panel/BrowserExtensionSidePanelDock'

type GlobalBrowserSlotProps = {
  browserTab: BrowserWorkspace
  isActive: boolean
  isPageVisible: boolean
}

/**
 * One global tab's pane. Like the worktree overlay slot it owns the webview viewport root, but it
 * fills the page instead of anchoring to a tab group, since the global Browser has no groups.
 */
export const GlobalBrowserSlot = memo(function GlobalBrowserSlot({
  browserTab,
  isActive,
  isPageVisible
}: GlobalBrowserSlotProps): React.JSX.Element {
  // Why: Electron destroys a webview's guest on reparent; the slot root must outlive chrome remounts.
  const setSlotViewportRef = useCallback(
    (node: HTMLDivElement | null): void => {
      if (!node) {
        const strandedPageIds = listBrowserPageViewportIdsInSlot(browserTab.id)
        registerBrowserOverlaySlotViewport(browserTab.id, null)
        for (const pageId of strandedPageIds) {
          void replacePersistentWebview(pageId)
        }
        return
      }
      registerBrowserOverlaySlotViewport(browserTab.id, node)
    },
    [browserTab.id]
  )
  const browserPageIds =
    browserTab.pageIds && browserTab.pageIds.length > 0
      ? browserTab.pageIds
      : [browserTab.activePageId ?? browserTab.id]
  const needsGuestPaint = useBrowserGuestPaintRetention(browserPageIds)
  const isMountAdmitted = useAnyBrowserPageMountAdmission(browserPageIds)
  const shown = isActive && isPageVisible
  const isPaintable = shown || needsGuestPaint || isMountAdmitted

  return (
    <div
      className="absolute inset-0 flex min-h-0 flex-col overflow-clip bg-background"
      style={{
        display: isPaintable ? 'flex' : 'none',
        opacity: shown ? 1 : 0,
        pointerEvents: shown ? 'auto' : 'none'
      }}
      data-global-browser-tab-id={browserTab.id}
      inert={!shown}
      aria-hidden={!shown}
    >
      <div ref={setSlotViewportRef} className="absolute inset-0 flex min-h-0 flex-col" />
      <BrowserExtensionSidePanelDock workspace={browserTab} isPaintable={isPaintable} />
      <DeferredBrowserContent mountEligible={isPaintable}>
        <BrowserPane
          browserTab={browserTab}
          isActive={shown}
          chromeShortcutScope={shown ? 'owned-target-focused' : 'inactive'}
        />
      </DeferredBrowserContent>
    </div>
  )
})
