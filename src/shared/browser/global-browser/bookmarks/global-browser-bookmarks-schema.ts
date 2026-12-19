import { z } from 'zod'
import { lazyZodSchema } from '../../../schema/lazy-zod-schema'
import {
  GLOBAL_BROWSER_BOOKMARKS_VERSION,
  emptyGlobalBrowserBookmarks,
  type BrowserBookmarkNode,
  type GlobalBrowserBookmarks
} from './global-browser-bookmarks-types'

export const BOOKMARK_LIMITS = {
  title: 200,
  url: 4096,
  favorites: 48,
  nodesPerSpace: 2000,
  spaces: 64,
  depth: 8
} as const

/** Only web pages can be saved; a stored javascript: or file: URL would run or read on click. */
export function isSavableBookmarkUrl(url: string): boolean {
  if (url.length > BOOKMARK_LIMITS.url) {
    return false
  }
  try {
    const { protocol } = new URL(url)
    return protocol === 'https:' || protocol === 'http:'
  } catch {
    return false
  }
}

const idSchema = () => z.string().min(1).max(128)
const titleSchema = () => z.string().max(BOOKMARK_LIMITS.title)

const LinkSchema = lazyZodSchema(() =>
  z.object({
    kind: z.literal('link'),
    id: idSchema(),
    title: titleSchema(),
    url: z.string().refine(isSavableBookmarkUrl),
    faviconUrl: z.string().max(BOOKMARK_LIMITS.url).nullable()
  })
)

const NodeSchema: z.ZodType<BrowserBookmarkNode> = z.lazy(() =>
  z.union([
    LinkSchema,
    z.object({
      kind: z.literal('folder'),
      id: idSchema(),
      title: titleSchema(),
      collapsed: z.boolean(),
      children: z.array(NodeSchema)
    })
  ])
)

const DocumentV1Schema = lazyZodSchema(() =>
  z.object({
    version: z.literal(GLOBAL_BROWSER_BOOKMARKS_VERSION),
    favorites: z.array(LinkSchema).max(BOOKMARK_LIMITS.favorites),
    pinnedBySpace: z.record(z.string().max(128), z.array(NodeSchema)),
    activeSpaceProfileId: z.string().max(128).nullable()
  })
)

function treeStats(
  nodes: readonly BrowserBookmarkNode[],
  depth = 1
): { count: number; depth: number } {
  let count = 0
  let maxDepth = nodes.length > 0 ? depth : 0
  for (const node of nodes) {
    count += 1
    if (node.kind === 'folder') {
      const child = treeStats(node.children, depth + 1)
      count += child.count
      maxDepth = Math.max(maxDepth, child.depth)
    }
  }
  return { count, depth: maxDepth }
}

/** True when the document stays inside the size limits main enforces before writing. */
export function isWithinBookmarkLimits(doc: GlobalBrowserBookmarks): boolean {
  const spaces = Object.values(doc.pinnedBySpace)
  if (spaces.length > BOOKMARK_LIMITS.spaces) {
    return false
  }
  return spaces.every((nodes) => {
    const stats = treeStats(nodes)
    return stats.count <= BOOKMARK_LIMITS.nodesPerSpace && stats.depth <= BOOKMARK_LIMITS.depth
  })
}

export type ParsedBookmarks =
  | { kind: 'ok'; bookmarks: GlobalBrowserBookmarks }
  /** Written by a newer Orca: shown read-only so this build never overwrites what it can't read. */
  | { kind: 'newer'; version: number }
  | { kind: 'invalid' }

/** Reads any saved version. Each future version adds one step here, oldest first. */
export function parseGlobalBrowserBookmarks(raw: unknown): ParsedBookmarks {
  if (raw === undefined || raw === null) {
    return { kind: 'ok', bookmarks: emptyGlobalBrowserBookmarks() }
  }
  const version =
    typeof raw === 'object' && 'version' in raw && typeof raw.version === 'number'
      ? raw.version
      : null
  if (version !== null && version > GLOBAL_BROWSER_BOOKMARKS_VERSION) {
    return { kind: 'newer', version }
  }
  const parsed = DocumentV1Schema.safeParse(raw)
  if (!parsed.success || !isWithinBookmarkLimits(parsed.data)) {
    return { kind: 'invalid' }
  }
  return { kind: 'ok', bookmarks: parsed.data }
}
