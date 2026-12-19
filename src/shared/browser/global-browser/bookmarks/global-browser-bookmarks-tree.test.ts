import { describe, expect, it } from 'vitest'
import {
  addPinnedNode,
  findBookmarkNode,
  makeBookmarkFolder,
  makeBookmarkLink,
  movePinnedNode,
  movePinnedNodeBefore
} from './global-browser-bookmarks-tree'
import { BOOKMARK_LIMITS, parseGlobalBrowserBookmarks } from './global-browser-bookmarks-schema'
import {
  emptyGlobalBrowserBookmarks,
  type BrowserBookmarkLink,
  type BrowserBookmarkNode,
  type GlobalBrowserBookmarks
} from './global-browser-bookmarks-types'

const SPACE = 'default'

function link(id: string): BrowserBookmarkLink {
  const made = makeBookmarkLink(id, id, `https://example.com/${id}`, null)
  if (!made) {
    throw new Error('test link must be savable')
  }
  return made
}

function ids(nodes: readonly BrowserBookmarkNode[]): string[] {
  return nodes.flatMap((node) => [node.id, ...(node.kind === 'folder' ? ids(node.children) : [])])
}

// a/ contains b/, which contains link x; link y sits at the top level.
function nested(): GlobalBrowserBookmarks {
  let doc = emptyGlobalBrowserBookmarks()
  doc = addPinnedNode(doc, SPACE, makeBookmarkFolder('a', 'A'))
  doc = addPinnedNode(doc, SPACE, makeBookmarkFolder('b', 'B'), 'a')
  doc = addPinnedNode(doc, SPACE, link('x'), 'b')
  return addPinnedNode(doc, SPACE, link('y'))
}

describe('pinned bookmark tree', () => {
  it('refuses to move a folder into itself or its own descendant', () => {
    const doc = nested()
    expect(movePinnedNode(doc, SPACE, 'a', 'a')).toBe(doc)
    expect(movePinnedNode(doc, SPACE, 'a', 'b')).toBe(doc)
  })

  it('moves a node without losing or duplicating anything', () => {
    const moved = movePinnedNode(nested(), SPACE, 'x', null, 0)
    expect(ids(moved.pinnedBySpace[SPACE] ?? []).sort()).toEqual(['a', 'b', 'x', 'y'])
    expect(moved.pinnedBySpace[SPACE]?.[0]?.id).toBe('x')
    const a = findBookmarkNode(moved.pinnedBySpace[SPACE] ?? [], 'b')
    expect(a?.kind === 'folder' ? a.children : null).toEqual([])
  })

  it('moves a row down past its sibling to the requested slot', () => {
    let doc = emptyGlobalBrowserBookmarks()
    for (const id of ['p', 'q', 'r']) {
      doc = addPinnedNode(doc, SPACE, link(id))
    }
    const moved = movePinnedNodeBefore(doc, SPACE, 'p', 'r')
    expect(ids(moved.pinnedBySpace[SPACE] ?? [])).toEqual(['q', 'p', 'r'])
  })

  it('refuses nesting past the depth limit', () => {
    let doc = emptyGlobalBrowserBookmarks()
    let parent: string | null = null
    for (let depth = 1; depth <= BOOKMARK_LIMITS.depth; depth++) {
      doc = addPinnedNode(doc, SPACE, makeBookmarkFolder(`f${depth}`, 'F'), parent)
      parent = `f${depth}`
    }
    expect(addPinnedNode(doc, SPACE, link('deep'), parent)).toBe(doc)
  })
})

describe('bookmark document parsing', () => {
  it('round-trips a saved document', () => {
    const doc = nested()
    const parsed = parseGlobalBrowserBookmarks(JSON.parse(JSON.stringify(doc)))
    expect(parsed).toEqual({ kind: 'ok', bookmarks: doc })
  })

  it('never saves a link that would run script or read local files', () => {
    expect(makeBookmarkLink('j', 'j', 'javascript:alert(1)', null)).toBeNull()
    expect(makeBookmarkLink('f', 'f', 'file:///etc/passwd', null)).toBeNull()
    const tampered = {
      ...emptyGlobalBrowserBookmarks(),
      favorites: [
        { kind: 'link', id: 'j', title: 'j', url: 'javascript:alert(1)', faviconUrl: null }
      ]
    }
    expect(parseGlobalBrowserBookmarks(tampered)).toEqual({ kind: 'invalid' })
  })

  it('drops an icon too large to save instead of refusing the bookmark', () => {
    const huge = `data:image/svg+xml,${'x'.repeat(BOOKMARK_LIMITS.url + 1)}`
    const saved = makeBookmarkLink('b', 'Big', 'https://example.com/', huge)
    expect(saved?.faviconUrl).toBeNull()
    const doc = addPinnedNode(emptyGlobalBrowserBookmarks(), SPACE, saved ?? link('b'))
    expect(parseGlobalBrowserBookmarks(JSON.parse(JSON.stringify(doc))).kind).toBe('ok')
  })

  it('reports a file from a newer Orca instead of reading it as empty', () => {
    expect(parseGlobalBrowserBookmarks({ version: 2, anything: true })).toEqual({
      kind: 'newer',
      version: 2
    })
  })
})
