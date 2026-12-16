import { readdirSync, statSync } from "node:fs";
import path from "node:path";

/** When the newest conversation in a thread folder was last saved. */
function getLastConversationTime(threadDirectory: string): number {
  const sessionsDirectory = path.join(threadDirectory, "sessions");
  try {
    return readdirSync(sessionsDirectory, { recursive: true })
      .map(String)
      .filter((file) => file.endsWith(".jsonl"))
      .reduce(
        (latest, file) =>
          Math.max(
            latest,
            statSync(path.join(sessionsDirectory, file)).mtimeMs,
          ),
        0,
      );
  } catch {
    return 0;
  }
}

/**
 * The folder that holds one thread's conversation.
 *
 * Threads used to be stored inside the worktree when they were created or
 * reopened from the sidebar, so a conversation found there stays in use.
 */
export function resolveThreadAgentDirectory({
  baseAgentDirectory,
  worktreePath,
  threadId,
}: {
  baseAgentDirectory: string;
  worktreePath: string;
  threadId: string;
}): string {
  const current = path.join(baseAgentDirectory, "threads", threadId);
  const inWorktree = path.join(
    worktreePath,
    ".pi",
    "agent",
    "threads",
    threadId,
  );

  return getLastConversationTime(inWorktree) > getLastConversationTime(current)
    ? inWorktree
    : current;
}
