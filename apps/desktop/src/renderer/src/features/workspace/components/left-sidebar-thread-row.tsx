import type { WorktreeSnapshot } from "@pi-desktop/shared";
import { cn, Tooltip, TooltipContent, TooltipTrigger } from "@pi-desktop/ui";
import * as React from "react";
import { formatShortAge } from "./left-sidebar-relative-time";
import { StatusIndicator } from "./left-sidebar-tree-indicators";
import {
  type IndicatorState,
  passiveIndicatorState,
  type ThreadContextMenuHandler,
} from "./left-sidebar-tree-types";

export interface ThreadRowProps {
  thread: WorktreeSnapshot["threads"][number];
  repositoryName: string;
  worktreeName: string;
  isActive: boolean;
  indicatorState: IndicatorState;
  onSelect: (id: string) => void;
  onContextMenu?: ThreadContextMenuHandler;
}

function ThreadRowImpl({
  thread,
  repositoryName,
  worktreeName,
  isActive,
  indicatorState,
  onSelect,
  onContextMenu,
}: ThreadRowProps) {
  const threadTitle = thread.title.trim() || "Untitled thread";
  const tooltipText = `${repositoryName} › ${worktreeName} › ${threadTitle}`;
  const resolvedState = isActive
    ? indicatorState
    : passiveIndicatorState(indicatorState);

  return (
    <div data-testid="thread-row">
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-current={isActive ? "true" : undefined}
            onClick={() => onSelect(thread.id)}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onContextMenu?.(e, thread.id, threadTitle);
            }}
            className={cn(
              "flex h-8 w-full min-w-0 items-center gap-2 rounded-md pl-4 pr-2 text-left text-sm",
              "transition-colors duration-150",
              "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30",
              isActive
                ? "bg-white/[0.09] text-white"
                : resolvedState === "idle"
                  ? "text-white/65 hover:bg-white/[0.05] hover:text-white/90"
                  : "text-white/90 hover:bg-white/[0.05]",
            )}
          >
            <span className="flex size-3.5 shrink-0 items-center justify-center">
              <StatusIndicator state={resolvedState} />
            </span>
            <span className="min-w-0 flex-1 truncate">{threadTitle}</span>
            {thread.lastActivityAt !== null ? (
              <span className="shrink-0 text-xs tabular-nums text-white/50">
                {formatShortAge(thread.lastActivityAt, Date.now())}
              </span>
            ) : null}
          </button>
        </TooltipTrigger>
        <TooltipContent side="right">{tooltipText}</TooltipContent>
      </Tooltip>
    </div>
  );
}

export const ThreadRow = React.memo(ThreadRowImpl);
