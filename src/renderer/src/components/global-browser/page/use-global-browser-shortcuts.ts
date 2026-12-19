import { useEffect } from 'react'
import { addAppKeyListener, removeAppKeyListener } from '@/lib/keyboard/app-keyboard-router'
import { isModalBackdropShown } from '@/lib/overlay-interaction/visible-overlay'
import { useAppStore } from '@/store/index'
import { keybindingMatchesAction } from '../../../../../shared/keybindings/matching'
import type { KeybindingActionId } from '../../../../../shared/keybindings/types'
import { GLOBAL_BROWSER_WORKTREE_ID } from '../../../../../shared/workspace/identity/global-browser-workspace-id'
import type { BrowserSidebarModel } from '../model/browser-sidebar-model'
import { setGlobalBrowserActiveSpace } from '../bookmarks/global-browser-bookmarks-store'
import { normalizeSpaceProfileId } from '../model/use-global-browser-model'

// Why: on this page there is no terminal to open, so the new-tab chords all mean a browser tab,
// as they do in other browsers. The workspace owner of these chords ignores them while hidden.
const NEW_TAB_ACTIONS: readonly KeybindingActionId[] = ['tab.newTerminal', 'tab.newBrowser']

function shortcutPlatform(): NodeJS.Platform {
  const agent = navigator.userAgent
  return agent.includes('Mac') ? 'darwin' : agent.includes('Windows') ? 'win32' : 'linux'
}

function reopenClosedGlobalTab(model: BrowserSidebarModel): void {
  const state = useAppStore.getState()
  // Why: the reopened record can arrive a frame later, so read its profile before reopening and
  // show its space first; the reopened tab then becomes that space's active tab.
  const next = state.recentlyClosedBrowserTabsByWorktree[GLOBAL_BROWSER_WORKTREE_ID]?.[0]
  const profileId = normalizeSpaceProfileId(next?.workspace.sessionProfileId)
  if (next && profileId !== model.spaceProfileId) {
    setGlobalBrowserActiveSpace(profileId)
  }
  state.reopenClosedTab(GLOBAL_BROWSER_WORKTREE_ID)
}

/** New-tab and reopen chords for the Browser page, from Orca's window or a focused page. */
export function useGlobalBrowserShortcuts(model: BrowserSidebarModel, isVisible: boolean): void {
  useEffect(() => {
    if (!isVisible) {
      return
    }
    const platform = shortcutPlatform()
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.repeat || useAppStore.getState().activeView !== 'browser') {
        return
      }
      const keybindings = useAppStore.getState().keybindings
      const matches = (actionId: KeybindingActionId): boolean =>
        keybindingMatchesAction(actionId, event, platform, keybindings)
      const isNewTab = NEW_TAB_ACTIONS.some(matches)
      const isReopen = !isNewTab && matches('tab.reopenClosed')
      if ((!isNewTab && !isReopen) || isModalBackdropShown()) {
        return
      }
      event.preventDefault()
      event.stopImmediatePropagation()
      if (isNewTab) {
        model.openTab()
      } else {
        reopenClosedGlobalTab(model)
      }
    }
    addAppKeyListener('keydown', onKeyDown)
    return () => removeAppKeyListener('keydown', onKeyDown)
  }, [model, isVisible])
}
