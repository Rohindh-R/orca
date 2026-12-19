// Why: synthetic local workspace that owns the app-wide Browser page's tabs; like the floating
// workspace it has no repo row, so persistence pruning must classify it without the repo catalog.
export const GLOBAL_BROWSER_WORKTREE_ID = 'global-browser'

export function isGlobalBrowserWorkspaceId(worktreeId: string | null | undefined): boolean {
  return worktreeId === GLOBAL_BROWSER_WORKTREE_ID
}
