import type React from 'react'

/** What a sidebar row carries while dragged; anything else (files, links from pages) is ignored. */
export type BrowserSidebarDragItem =
  | { kind: 'tab'; tabId: string }
  | { kind: 'pinned'; id: string }
  | { kind: 'favorite'; id: string }

const DRAG_TYPE = 'application/x-orca-browser-sidebar'

export function startSidebarDrag(event: React.DragEvent, item: BrowserSidebarDragItem): void {
  event.dataTransfer.setData(DRAG_TYPE, JSON.stringify(item))
  event.dataTransfer.effectAllowed = 'move'
}

/** True while a sidebar row is over this target; the payload itself is only readable on drop. */
export function isSidebarDrag(event: React.DragEvent): boolean {
  return event.dataTransfer.types.includes(DRAG_TYPE)
}

export function readSidebarDrag(event: React.DragEvent): BrowserSidebarDragItem | null {
  try {
    const parsed: unknown = JSON.parse(event.dataTransfer.getData(DRAG_TYPE))
    if (!parsed || typeof parsed !== 'object' || !('kind' in parsed)) {
      return null
    }
    if (parsed.kind === 'tab' && 'tabId' in parsed && typeof parsed.tabId === 'string') {
      return { kind: 'tab', tabId: parsed.tabId }
    }
    if (
      (parsed.kind === 'pinned' || parsed.kind === 'favorite') &&
      'id' in parsed &&
      typeof parsed.id === 'string'
    ) {
      return { kind: parsed.kind, id: parsed.id }
    }
    return null
  } catch {
    return null
  }
}

/** Accepts sidebar drags on a target and reports hover so the target can highlight. */
export function sidebarDropTargetProps(
  onDrop: (item: BrowserSidebarDragItem) => void,
  setOver: (over: boolean) => void
): Pick<React.HTMLAttributes<HTMLElement>, 'onDragOver' | 'onDragLeave' | 'onDrop'> {
  return {
    onDragOver: (event) => {
      if (!isSidebarDrag(event)) {
        return
      }
      event.preventDefault()
      event.stopPropagation()
      event.dataTransfer.dropEffect = 'move'
      setOver(true)
    },
    onDragLeave: () => setOver(false),
    onDrop: (event) => {
      setOver(false)
      const item = readSidebarDrag(event)
      if (item) {
        event.preventDefault()
        event.stopPropagation()
        onDrop(item)
      }
    }
  }
}
