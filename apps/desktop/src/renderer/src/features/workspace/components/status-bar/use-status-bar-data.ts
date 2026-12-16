import type {
  GitRepositoryStatus,
  ShellAgentMode,
  ShellGitSnapshot,
} from "@pi-desktop/shared";

export interface StatusBarSignals {
  branchName: string | null;
  stagedCount: number;
  unstagedCount: number;
  /** Friendly model name, or null when no model is in use. */
  activeModel: string | null;
  isMockAgent: boolean;
  notificationsCount: number;
}

export interface UseStatusBarDataInput {
  gitStatus?: GitRepositoryStatus | null;
  shellGit?: ShellGitSnapshot | null;
  currentModelName?: string | null;
  agentMode?: ShellAgentMode;
  notificationsCount?: number | null;
}

/**
 * Aggregates the signals rendered by the bottom status bar into a single
 * stable shape. Missing data is normalized so consumers never crash on
 * absent fields. This is intentionally a pure function (not a React hook)
 * so it is trivial to unit-test and inexpensive to recompute on every
 * render of the parent shell.
 */
export function useStatusBarData({
  gitStatus,
  shellGit,
  currentModelName,
  agentMode,
  notificationsCount,
}: UseStatusBarDataInput): StatusBarSignals {
  const branchName =
    gitStatus?.branch ?? (shellGit?.branch ? shellGit.branch : null);

  const stagedCount =
    gitStatus?.stagedChanges.length ?? shellGit?.stagedCount ?? 0;
  const unstagedCount =
    gitStatus?.unstagedChanges.length ?? shellGit?.modifiedCount ?? 0;

  const isMockAgent = agentMode === "mock";
  const activeModel = isMockAgent ? null : currentModelName?.trim() || null;

  return {
    branchName,
    stagedCount,
    unstagedCount,
    activeModel,
    isMockAgent,
    notificationsCount: Math.max(0, notificationsCount ?? 0),
  };
}
