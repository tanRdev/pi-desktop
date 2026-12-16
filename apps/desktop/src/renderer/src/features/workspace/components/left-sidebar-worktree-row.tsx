import type { WorktreeSnapshot } from "@pi-desktop/shared";
import { cn, Tooltip, TooltipContent, TooltipTrigger } from "@pi-desktop/ui";
import * as React from "react";
import { GitBranch, Plus } from "@/components/ui/phosphor-icons";
import { ThreadRow } from "./left-sidebar-thread-row";
import type {
  IndicatorState,
  ThreadContextMenuHandler,
  WorktreeContextMenuHandler,
} from "./left-sidebar-tree-types";
import { getWorktreeGitState } from "./worktree-git-state";

export interface WorktreeRowProps {
  session: WorktreeSnapshot;
  repositoryName: string;
  isActive: boolean;
  activeThreadId: string | null;
  isPromptExecuting?: boolean;
  threadLastViewedAt?: Record<string, number>;
  onSelect: (id: string) => void;
  onSelectThread: (threadId: string) => void;
  onCreateThread?: (worktreeId: string) => void;
  onContextMenu?: WorktreeContextMenuHandler;
  onThreadContextMenu?: ThreadContextMenuHandler;
}

function WorktreeRowImpl({
  session,
  repositoryName,
  isActive,
  activeThreadId,
  isPromptExecuting,
  threadLastViewedAt,
  onSelect,
  onSelectThread,
  onCreateThread,
  onContextMenu,
  onThreadContextMenu,
}: WorktreeRowProps) {
  const ahead = session.git.ahead ?? 0;
  const behind = session.git.behind ?? 0;
  const isDirty = session.git.hasChanges ?? false;
  const prStatus = session.git.prStatus ?? null;
  const gitState = getWorktreeGitState({ ahead, behind, isDirty, prStatus });

  return (
    <div data-testid="session-row">
      <div className="group/tree flex items-center rounded-md pr-1 transition-colors duration-150 hover:bg-white/[0.05]">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={() => onSelect(session.id)}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onContextMenu?.(e, session.id, session.label);
              }}
              className={cn(
                "flex h-7 min-w-0 flex-1 items-center gap-2 rounded-md pl-4 pr-2 text-left text-xs",
                "transition-colors duration-150",
                "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30",
                isActive
                  ? "text-white/90"
                  : "text-white/60 hover:text-white/80",
              )}
            >
              <GitBranch
                aria-hidden="true"
                weight={isActive ? "bold" : "regular"}
                className={cn(
                  "size-3.5 shrink-0",
                  isActive ? "text-sky-300" : "text-white/55",
                )}
              />

              <span className="min-w-0 flex-1 truncate font-mono">
                {session.label}
              </span>

              {ahead > 0 || behind > 0 ? (
                <span className="flex shrink-0 items-center gap-1 font-mono">
                  {ahead > 0 ? (
                    <span className="text-[var(--color-accent)]">+{ahead}</span>
                  ) : null}
                  {behind > 0 ? (
                    <span className="text-sky-300">−{behind}</span>
                  ) : null}
                </span>
              ) : null}

              {gitState.icon ? (
                <span
                  data-testid="worktree-git-state"
                  className="flex shrink-0 items-center justify-center"
                >
                  {gitState.icon}
                  <span className="sr-only">{gitState.label}</span>
                </span>
              ) : null}
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">
            <div>
              {repositoryName} › {session.label}
            </div>
            <div className="text-white/60">{gitState.label}</div>
          </TooltipContent>
        </Tooltip>
        {onCreateThread ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => onCreateThread(session.id)}
                aria-label={`New thread in ${session.label}`}
                className="flex size-6 shrink-0 items-center justify-center rounded text-white/60 opacity-0 transition-[color,background-color,opacity] duration-150 hover:bg-white/[0.08] hover:text-white focus-visible:opacity-100 group-hover/tree:opacity-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30"
              >
                <Plus aria-hidden="true" className="size-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top">
              New thread in {session.label}
            </TooltipContent>
          </Tooltip>
        ) : null}
      </div>

      {session.threads.length > 0 && (
        <div className="mt-0.5 space-y-px">
          {session.threads.map((thread) => {
            const isThreadActive = thread.id === activeThreadId;
            const isThreadStreaming =
              thread.runtime.status === "streaming" ||
              (isThreadActive && Boolean(isPromptExecuting));
            const threadIndicatorState: IndicatorState = isThreadStreaming
              ? "streaming"
              : !isThreadActive &&
                  thread.lastActivityAt !== null &&
                  thread.lastActivityAt > (threadLastViewedAt?.[thread.id] ?? 0)
                ? "unread"
                : "idle";

            return (
              <ThreadRow
                key={thread.id}
                thread={thread}
                repositoryName={repositoryName}
                worktreeName={session.label}
                isActive={isThreadActive}
                indicatorState={threadIndicatorState}
                onSelect={onSelectThread}
                onContextMenu={onThreadContextMenu}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

export const WorktreeRow = React.memo(WorktreeRowImpl);
