import { describe, expect, it } from 'vitest'
import { resolveBookmarkTabs } from './resolve-bookmark-tabs'

const tab = (id: string, url: string) => ({ id, url })

describe('resolveBookmarkTabs', () => {
  it('keeps the tab a bookmark opened even after it navigated elsewhere', () => {
    const result = resolveBookmarkTabs(
      [tab('b1', 'https://a.test/')],
      [tab('t1', 'https://a.test/inbox')],
      {
        b1: 't1'
      }
    )
    expect(result).toEqual({ b1: 't1' })
  })

  it('rejoins a restored tab by URL, and gives one tab to only one bookmark', () => {
    const result = resolveBookmarkTabs(
      [tab('b1', 'https://a.test/'), tab('b2', 'https://a.test/')],
      [tab('t1', 'https://a.test/')],
      {}
    )
    expect(result).toEqual({ b1: 't1' })
  })

  it('ignores a link to a closed tab', () => {
    expect(resolveBookmarkTabs([tab('b1', 'https://a.test/')], [], { b1: 'gone' })).toEqual({})
  })
})
