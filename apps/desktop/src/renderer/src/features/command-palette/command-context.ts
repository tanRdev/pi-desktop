import * as React from "react";

/**
 * What is open right now. The workspace shell publishes this so commands can
 * hide themselves when they would do nothing (see `Command.when`).
 */
export interface CommandContext {
  readonly hasRepository: boolean;
  readonly hasWorktree: boolean;
  readonly hasActiveThread: boolean;
  /** Id of the file shown in the main pane, if any. */
  readonly openFileId: string | null;
  readonly workspacePath: string | null;
}

const EMPTY_CONTEXT: CommandContext = {
  hasRepository: false,
  hasWorktree: false,
  hasActiveThread: false,
  openFileId: null,
  workspacePath: null,
};

let current: CommandContext = EMPTY_CONTEXT;

export function getCommandContext(): CommandContext {
  return current;
}

export function setCommandContext(next: CommandContext): void {
  current = next;
}

export function resetCommandContext(): void {
  current = EMPTY_CONTEXT;
}

/** Publishes the context while the calling component is mounted. */
export function usePublishCommandContext({
  hasRepository,
  hasWorktree,
  hasActiveThread,
  openFileId,
  workspacePath,
}: CommandContext): void {
  React.useEffect(() => {
    setCommandContext({
      hasRepository,
      hasWorktree,
      hasActiveThread,
      openFileId,
      workspacePath,
    });
  }, [hasRepository, hasWorktree, hasActiveThread, openFileId, workspacePath]);

  React.useEffect(() => resetCommandContext, []);
}
