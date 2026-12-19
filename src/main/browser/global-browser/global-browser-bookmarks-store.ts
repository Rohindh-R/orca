import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { AtomicSnapshotWriter } from '../../persistence/atomic-snapshot-writer'
import { parseGlobalBrowserBookmarks } from '../../../shared/browser/global-browser/bookmarks/global-browser-bookmarks-schema'
import type {
  GlobalBrowserBookmarksReadResult,
  GlobalBrowserBookmarksWriteResult
} from '../../../shared/browser/global-browser/bookmarks/global-browser-bookmarks-ipc'

const FILE_NAME = 'global-browser-bookmarks.json'

let filePath: string | null = null
let writer: AtomicSnapshotWriter | null = null
// Why: a file from a newer Orca or a damaged file must survive; this build only reads around it.
let writable = true

/** Points the store at the active Orca profile, beside its other browser data. */
export function configureGlobalBrowserBookmarks(profileDirectory: string): void {
  const file = join(profileDirectory, FILE_NAME)
  filePath = file
  writer = new AtomicSnapshotWriter(() => file, { fileMode: 0o600, skipUnchanged: true })
  writable = true
}

export async function readGlobalBrowserBookmarks(): Promise<GlobalBrowserBookmarksReadResult> {
  if (!filePath || !writer) {
    return { kind: 'unavailable' }
  }
  let raw: unknown = null
  try {
    const content = await readFile(filePath, 'utf8')
    writer.primeCommittedContent(content)
    raw = JSON.parse(content)
  } catch (error) {
    const missing = error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT'
    if (!missing) {
      console.warn(
        '[global-browser-bookmarks] Could not read bookmarks; keeping the file untouched:',
        error
      )
      writable = false
      return { kind: 'unreadable' }
    }
  }
  const parsed = parseGlobalBrowserBookmarks(raw)
  if (parsed.kind !== 'ok') {
    writable = false
    return parsed.kind === 'newer'
      ? { kind: 'newer', version: parsed.version }
      : { kind: 'unreadable' }
  }
  writable = true
  return { kind: 'ok', bookmarks: parsed.bookmarks }
}

export async function writeGlobalBrowserBookmarks(
  candidate: unknown
): Promise<GlobalBrowserBookmarksWriteResult> {
  if (!writer || !writable) {
    return { ok: false, reason: 'read-only' }
  }
  const parsed = parseGlobalBrowserBookmarks(candidate)
  if (parsed.kind !== 'ok') {
    return { ok: false, reason: 'invalid' }
  }
  const content = `${JSON.stringify(parsed.bookmarks, null, 2)}\n`
  await writer.write(() => content)
  return { ok: true }
}
