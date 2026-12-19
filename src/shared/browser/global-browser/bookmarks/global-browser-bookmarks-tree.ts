import { BOOKMARK_LIMITS, isSavableBookmarkUrl } from './global-browser-bookmarks-schema'
import type {
  BrowserBookmarkFolder,
  BrowserBookmarkLink,
  BrowserBookmarkNode,
  GlobalBrowserBookmarks
} from './global-browser-bookmarks-types'

// Every operation returns a new document and leaves its input untouched; a refused change returns the input.

function clampTitle(title: string): string {
  return title.trim().slice(0, BOOKMARK_LIMITS.title)
}

export function makeBookmarkLink(
  id: string,
  title: string,
  url: string,
  faviconUrl: string | null
): BrowserBookmarkLink | null {
  if (!isSavableBookmarkUrl(url)) {
    return null
  }
  // An icon too large to save (a long data: URL) is dropped rather than refusing the bookmark.
  const icon = faviconUrl && faviconUrl.length <= BOOKMARK_LIMITS.url ? faviconUrl : null
  return { kind: 'link', id, title: clampTitle(title) || url, url, faviconUrl: icon }
}

export function makeBookmarkFolder(id: string, title: string): BrowserBookmarkFolder {
  return { kind: 'folder', id, title: clampTitle(title), collapsed: false, children: [] }
}

export function addFavorite(
  doc: GlobalBrowserBookmarks,
  link: BrowserBookmarkLink
): GlobalBrowserBookmarks {
  if (
    doc.favorites.length >= BOOKMARK_LIMITS.favorites ||
    doc.favorites.some((f) => f.url === link.url)
  ) {
    return doc
  }
  return { ...doc, favorites: [...doc.favorites, link] }
}

export function removeFavorite(doc: GlobalBrowserBookmarks, id: string): GlobalBrowserBookmarks {
  const favorites = doc.favorites.filter((f) => f.id !== id)
  return favorites.length === doc.favorites.length ? doc : { ...doc, favorites }
}

export function findBookmarkNode(
  nodes: readonly BrowserBookmarkNode[],
  id: string
): BrowserBookmarkNode | null {
  for (const node of nodes) {
    if (node.id === id) {
      return node
    }
    if (node.kind === 'folder') {
      const found = findBookmarkNode(node.children, id)
      if (found) {
        return found
      }
    }
  }
  return null
}

function countNodes(nodes: readonly BrowserBookmarkNode[]): number {
  let count = 0
  for (const node of nodes) {
    count += 1 + (node.kind === 'folder' ? countNodes(node.children) : 0)
  }
  return count
}

function depthOf(nodes: readonly BrowserBookmarkNode[], id: string, depth = 1): number | null {
  for (const node of nodes) {
    if (node.id === id) {
      return depth
    }
    if (node.kind === 'folder') {
      const found = depthOf(node.children, id, depth + 1)
      if (found !== null) {
        return found
      }
    }
  }
  return null
}

function subtreeHeight(node: BrowserBookmarkNode): number {
  if (node.kind === 'link' || node.children.length === 0) {
    return 1
  }
  return 1 + Math.max(...node.children.map(subtreeHeight))
}

function mapTree(
  nodes: readonly BrowserBookmarkNode[],
  update: (node: BrowserBookmarkNode) => BrowserBookmarkNode | null
): BrowserBookmarkNode[] {
  const next: BrowserBookmarkNode[] = []
  for (const node of nodes) {
    const updated = update(node)
    if (updated === null) {
      continue
    }
    next.push(
      updated.kind === 'folder'
        ? { ...updated, children: mapTree(updated.children, update) }
        : updated
    )
  }
  return next
}

function insertAt(
  nodes: readonly BrowserBookmarkNode[],
  node: BrowserBookmarkNode,
  index: number | undefined
): BrowserBookmarkNode[] {
  const at = index === undefined ? nodes.length : Math.max(0, Math.min(index, nodes.length))
  return [...nodes.slice(0, at), node, ...nodes.slice(at)]
}

function insertInto(
  nodes: readonly BrowserBookmarkNode[],
  node: BrowserBookmarkNode,
  parentId: string | null,
  index: number | undefined
): BrowserBookmarkNode[] {
  if (parentId === null) {
    return insertAt(nodes, node, index)
  }
  return mapTree(nodes, (candidate) =>
    candidate.kind === 'folder' && candidate.id === parentId
      ? { ...candidate, collapsed: false, children: insertAt(candidate.children, node, index) }
      : candidate
  )
}

function withSpace(
  doc: GlobalBrowserBookmarks,
  space: string,
  nodes: BrowserBookmarkNode[]
): GlobalBrowserBookmarks {
  return { ...doc, pinnedBySpace: { ...doc.pinnedBySpace, [space]: nodes } }
}

/** Adds a pinned link or folder at the top level or inside a folder; refuses past the size limits. */
export function addPinnedNode(
  doc: GlobalBrowserBookmarks,
  space: string,
  node: BrowserBookmarkNode,
  parentId: string | null = null,
  index?: number
): GlobalBrowserBookmarks {
  const nodes = doc.pinnedBySpace[space] ?? []
  if (countNodes(nodes) + countNodes([node]) > BOOKMARK_LIMITS.nodesPerSpace) {
    return doc
  }
  if (parentId !== null) {
    const parent = findBookmarkNode(nodes, parentId)
    const parentDepth = depthOf(nodes, parentId)
    if (parent?.kind !== 'folder' || parentDepth === null) {
      return doc
    }
    if (parentDepth + subtreeHeight(node) > BOOKMARK_LIMITS.depth) {
      return doc
    }
  }
  return withSpace(doc, space, insertInto(nodes, node, parentId, index))
}

export function removePinnedNode(
  doc: GlobalBrowserBookmarks,
  space: string,
  id: string
): GlobalBrowserBookmarks {
  const nodes = doc.pinnedBySpace[space] ?? []
  if (!findBookmarkNode(nodes, id)) {
    return doc
  }
  return withSpace(
    doc,
    space,
    mapTree(nodes, (node) => (node.id === id ? null : node))
  )
}

export function renamePinnedNode(
  doc: GlobalBrowserBookmarks,
  space: string,
  id: string,
  title: string
): GlobalBrowserBookmarks {
  const nodes = doc.pinnedBySpace[space] ?? []
  const nextTitle = clampTitle(title)
  if (!nextTitle || !findBookmarkNode(nodes, id)) {
    return doc
  }
  return withSpace(
    doc,
    space,
    mapTree(nodes, (node) => (node.id === id ? { ...node, title: nextTitle } : node))
  )
}

export function setPinnedFolderCollapsed(
  doc: GlobalBrowserBookmarks,
  space: string,
  id: string,
  collapsed: boolean
): GlobalBrowserBookmarks {
  const nodes = doc.pinnedBySpace[space] ?? []
  return withSpace(
    doc,
    space,
    mapTree(nodes, (node) =>
      node.kind === 'folder' && node.id === id ? { ...node, collapsed } : node
    )
  )
}

/**
 * Moves a node under a new parent (null = top level). Refuses a folder into itself or its own
 * descendant, a missing target, and a move that would exceed the depth limit.
 */
export function movePinnedNode(
  doc: GlobalBrowserBookmarks,
  space: string,
  id: string,
  parentId: string | null,
  index?: number
): GlobalBrowserBookmarks {
  const nodes = doc.pinnedBySpace[space] ?? []
  const node = findBookmarkNode(nodes, id)
  if (!node || parentId === id) {
    return doc
  }
  // A folder's own descendants leave with it, so a move into one finds no parent and is refused.
  const without = mapTree(nodes, (candidate) => (candidate.id === id ? null : candidate))
  const parent = parentId === null ? null : findBookmarkNode(without, parentId)
  if (parentId !== null && parent?.kind !== 'folder') {
    return doc
  }
  const parentDepth = parentId === null ? 0 : (depthOf(without, parentId) ?? 0)
  if (parentDepth + subtreeHeight(node) > BOOKMARK_LIMITS.depth) {
    return doc
  }
  return withSpace(doc, space, insertInto(without, node, parentId, index))
}

/** Where a node sits: its parent folder (null = top level) and its index among that parent's children. */
export function locateBookmarkNode(
  nodes: readonly BrowserBookmarkNode[],
  id: string,
  parentId: string | null = null
): { parentId: string | null; index: number } | null {
  for (const [index, node] of nodes.entries()) {
    if (node.id === id) {
      return { parentId, index }
    }
    if (node.kind === 'folder') {
      const found = locateBookmarkNode(node.children, id, node.id)
      if (found) {
        return found
      }
    }
  }
  return null
}

/** Moves a node to sit just before `beforeId`, measured after the node leaves its old place. */
export function movePinnedNodeBefore(
  doc: GlobalBrowserBookmarks,
  space: string,
  id: string,
  beforeId: string
): GlobalBrowserBookmarks {
  const nodes = doc.pinnedBySpace[space] ?? []
  if (id === beforeId) {
    return doc
  }
  const without = mapTree(nodes, (candidate) => (candidate.id === id ? null : candidate))
  const target = locateBookmarkNode(without, beforeId)
  if (!target) {
    return doc
  }
  return movePinnedNode(doc, space, id, target.parentId, target.index)
}
