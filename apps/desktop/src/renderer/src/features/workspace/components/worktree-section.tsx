import {
  CaretDown,
  CaretRight,
  GitBranch,
  Plus,
  Spinner,
} from "@phosphor-icons/react";
import type { WorktreeSnapshot } from "@pi-desktop/shared";
import { cn } from "@pi-desktop/ui";
import * as React from "react";
import { ThreadListItem } from "./thread-list-item";

export interface WorktreeSectionProps {
  worktree: WorktreeSnapshot;
  activeThreadId: string | null;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onSelectThread: (threadId: string) => void;
  onCreateThread: () => void | Promise<void>;
  onCloseThread?: (threadId: string) => void;
}

export function WorktreeSection({
  worktree,
  activeThreadId,
  isExpanded,
  onToggleExpand,
  onSelectThread,
  onCreateThread,
  onCloseThread,
}: WorktreeSectionProps) {
  const [isCreatingThread, setIsCreatingThread] = React.useState(false);

  const handleCreateThread = React.useCallback(async () => {
    setIsCreatingThread(true);
    try {
      await onCreateThread();
    } finally {
      setIsCreatingThread(false);
    }
  }, [onCreateThread]);

  const isWorktreeActive = worktree.threads.some(
    (thread) => thread.id === activeThreadId,
  );

  return (
    <div
      data-testid="worktree-section"
      data-worktree-id={worktree.id}
      data-worktree-label={worktree.label}
    >
      {/* Worktree Header - Linear style: minimal, muted inactive state */}
      <button
        type="button"
        onClick={onToggleExpand}
        className={cn(
          "group flex w-full items-center gap-1.5 px-1.5 py-1.5 text-left transition-all duration-[var(--duration-fast)]",
          isExpanded || isWorktreeActive
            ? "text-white/70"
            : "text-white/60 hover:text-white/60",
        )}
      >
        <GitBranch
          className={cn(
            "size-3.5 shrink-0 transition-colors",
            isExpanded || isWorktreeActive
              ? "text-white/55"
              : "text-white/55 group-hover:text-white/60",
          )}
          weight="regular"
        />
        <span
          className={cn(
            "min-w-0 flex-1 truncate text-xs leading-none",
            isExpanded || isWorktreeActive
              ? "text-white/70 font-normal"
              : "group-hover:text-white/65",
          )}
        >
          {worktree.label}
        </span>
        <span
          className={cn(
            "flex size-3.5 shrink-0 items-center justify-center transition-colors",
            isExpanded
              ? "text-white/55"
              : "text-white/55 group-hover:text-white/60",
          )}
        >
          {isExpanded ? (
            <CaretDown className="size-3" weight="bold" />
          ) : (
            <CaretRight className="size-3" weight="bold" />
          )}
        </span>
      </button>

      {/* Thread List - seamlessly connected with vertical line */}
      <div
        className={cn(
          "grid transition-all duration-200 ease-out",
          isExpanded
            ? "grid-rows-[1fr] opacity-100"
            : "grid-rows-[0fr] opacity-0",
        )}
      >
        <div className="overflow-hidden">
          <div className="relative py-1">
            {/* Vertical connector line for threads - stronger when active */}
            <div
              className={cn(
                "absolute left-[11px] top-0 bottom-2 w-px bg-gradient-to-b",
                isWorktreeActive
                  ? "from-white/[0.08] via-white/[0.05] to-transparent"
                  : "from-white/[0.04] via-white/[0.03] to-transparent",
              )}
            />
            <div className="space-y-0 pl-6">
              {worktree.threads.map((thread, index) => (
                <div
                  key={thread.id}
                  className="stagger-item relative"
                  style={{ animationDelay: `${Math.min(index * 20, 160)}ms` }}
                >
                  {/* Horizontal connector line - stronger when thread is active */}
                  <div
                    className={cn(
                      "absolute left-[-9px] top-[13px] w-3 h-px",
                      thread.id === activeThreadId
                        ? "bg-white/[0.08]"
                        : "bg-white/[0.06]",
                    )}
                  />
                  <ThreadListItem
                    thread={thread}
                    isActive={thread.id === activeThreadId}
                    onClick={() => onSelectThread(thread.id)}
                    onClose={
                      onCloseThread ? () => onCloseThread(thread.id) : undefined
                    }
                  />
                </div>
              ))}
            </div>

            {/* New chat button - connected to tree */}
            <button
              type="button"
              data-testid="create-thread-button"
              aria-label="Start new chat"
              disabled={isCreatingThread}
              className={cn(
                "relative mt-1 flex h-7 w-full items-center gap-1.5 px-1.5 py-1 text-xs",
                "text-white/60 transition-all duration-[var(--duration-fast)]",
                "hover:bg-white/[0.06] hover:text-white/60",
                isCreatingThread && "pointer-events-none opacity-50",
              )}
              onClick={(e) => {
                e.stopPropagation();
                void handleCreateThread();
              }}
            >
              {/* Horizontal connector */}
              <div className="absolute left-[-9px] top-1/2 -translate-y-1/2 w-3 h-px bg-white/[0.06]" />
              {isCreatingThread ? (
                <Spinner className="size-3.5 animate-spin" />
              ) : (
                <Plus className="size-3.5" weight="bold" />
              )}
              <span>{isCreatingThread ? "Creating…" : "New chat"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
