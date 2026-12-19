import type React from 'react'
import { useSyncExternalStore } from 'react'
import type { BrowserSidebarModel } from '../model/browser-sidebar-model'

/** Where a section sits: pinned above the list, in the scrolling list, or pinned at the bottom. */
export type BrowserSidebarPlacement = 'top' | 'list' | 'footer'

export type BrowserSidebarSectionProps = { model: BrowserSidebarModel }

/** One brick of the browser sidebar. Lower `order` renders first within its placement. */
export type BrowserSidebarSection = {
  id: string
  placement: BrowserSidebarPlacement
  order: number
  Component: React.ComponentType<BrowserSidebarSectionProps>
}

const sections = new Map<string, BrowserSidebarSection>()
const listeners = new Set<() => void>()
let snapshot: readonly BrowserSidebarSection[] = []

function publish(): void {
  snapshot = [...sections.values()].sort((a, b) => a.order - b.order)
  for (const listener of listeners) {
    listener()
  }
}

/** Adds or replaces a section by id; the returned function removes exactly this registration. */
export function registerBrowserSidebarSection(section: BrowserSidebarSection): () => void {
  sections.set(section.id, section)
  publish()
  return () => {
    if (sections.get(section.id) === section) {
      sections.delete(section.id)
      publish()
    }
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const getSnapshot = (): readonly BrowserSidebarSection[] => snapshot

export function useBrowserSidebarSections(): readonly BrowserSidebarSection[] {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}
