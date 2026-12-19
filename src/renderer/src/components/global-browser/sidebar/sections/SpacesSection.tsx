import { useEffect, useMemo } from 'react'
import { Settings2 } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { appStoreActions } from '@/store/actions'
import { useAppStore } from '@/store/index'
import { useAppStoreEntry } from '@/store/use-app-store-keys'
import { translateBrowserSessionProfileLabel } from '@/lib/browser/profiles/browser-session-profile-label'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../../../shared/execution-host/execution-host'
import type { BrowserSessionProfile } from '../../../../../../shared/browser/workspaces/browser-workspace-types'
import { useGlobalBrowserBookmarks } from '../../bookmarks/global-browser-bookmarks-store'
import { normalizeSpaceProfileId } from '../../model/use-global-browser-model'
import type { BrowserSidebarSectionProps } from '../browser-sidebar-sections'

const NO_PROFILES: readonly BrowserSessionProfile[] = []

function initialOf(label: string): string {
  return label.trim().charAt(0).toUpperCase() || '?'
}

/** One space per browser profile; repo- and workspace-managed profiles stay out of the switcher. */
function useSpaceProfiles(): readonly BrowserSessionProfile[] {
  const listed = useAppStoreEntry('browserSessionProfilesByHostId', LOCAL_EXECUTION_HOST_ID)
  const profiles = listed ?? NO_PROFILES
  useEffect(() => {
    void appStoreActions.fetchBrowserSessionProfiles(LOCAL_EXECUTION_HOST_ID)
  }, [])
  return useMemo(() => profiles.filter((profile) => !profile.owner), [profiles])
}

function openProfileSettings(): void {
  const state = useAppStore.getState()
  state.openSettingsTarget({ pane: 'browser', repoId: null, sectionId: 'browser-session-cookies' })
  state.openSettingsPage()
}

/** Switches spaces: each space has its own pinned sites, tabs, and cookies (its browser profile). */
export function SpacesSection({ model }: BrowserSidebarSectionProps): React.JSX.Element | null {
  const t = useTranslate()
  const ready = useGlobalBrowserBookmarks((state) => state.status === 'ready')
  const profiles = useSpaceProfiles()
  const { spaceProfileId, setSpace } = model
  const spaceExists =
    spaceProfileId === null ||
    profiles.some((profile) => normalizeSpaceProfileId(profile.id) === spaceProfileId)
  useEffect(() => {
    // A deleted profile's space falls back to Default instead of showing an empty sidebar.
    if (ready && profiles.length > 0 && !spaceExists) {
      setSpace(null)
    }
  }, [ready, profiles.length, spaceExists, setSpace])
  if (!ready) {
    return null
  }
  return (
    <div
      className="flex items-center gap-1"
      role="radiogroup"
      aria-label={t('globalBrowser.spaces.label', 'Spaces')}
      data-browser-sidebar-section="spaces"
    >
      <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
        {profiles.map((profile) => {
          const id = normalizeSpaceProfileId(profile.id)
          const label = translateBrowserSessionProfileLabel(profile.label, profile.id)
          const selected = id === spaceProfileId
          return (
            <Tooltip key={profile.id}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={label}
                  className={cn(
                    'flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground',
                    selected && 'bg-accent text-foreground ring-1 ring-border'
                  )}
                  onClick={() => setSpace(id)}
                >
                  {initialOf(label)}
                </button>
              </TooltipTrigger>
              <TooltipContent side="top">{label}</TooltipContent>
            </Tooltip>
          )
        })}
      </div>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={t('globalBrowser.spaces.manage', 'Manage profiles')}
            onClick={openProfileSettings}
          >
            <Settings2 className="size-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="top">
          {t('globalBrowser.spaces.manage', 'Manage profiles')}
        </TooltipContent>
      </Tooltip>
    </div>
  )
}
