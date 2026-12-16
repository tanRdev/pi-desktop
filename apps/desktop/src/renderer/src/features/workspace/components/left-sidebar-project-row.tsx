import type { RepositorySnapshot } from "@pi-desktop/shared";
import { cn, Tooltip, TooltipContent, TooltipTrigger } from "@pi-desktop/ui";
import * as React from "react";
import {
  CaretRight,
  Folder,
  FolderOpen,
  Plus,
} from "@/components/ui/phosphor-icons";
import { getRepositoryName } from "./left-sidebar-tree-types";

export interface ProjectRowProps {
  repository: RepositorySnapshot;
  isActive: boolean;
  isExpanded: boolean;
  sessionCount: number;
  onSelect: (id: string) => void;
  onContextMenu: (e: React.MouseEvent, repo: RepositorySnapshot) => void;
  onCreateSession?: () => void | Promise<void>;
  isCreatingSession?: boolean;
}

function ProjectRowImpl({
  repository,
  isActive,
  isExpanded,
  sessionCount: _sessionCount,
  onSelect,
  onContextMenu,
  onCreateSession,
  isCreatingSession,
}: ProjectRowProps) {
  const FolderIcon = isExpanded ? FolderOpen : Folder;

  return (
    <div
      data-testid="workspace-row"
      onContextMenu={(e) => onContextMenu(e, repository)}
      className="group/repo flex w-full items-center rounded-md pr-1 transition-colors duration-150 hover:bg-white/[0.05]"
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-expanded={isExpanded}
            onClick={() => onSelect(repository.id)}
            className={cn(
              "flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md px-2 text-left",
              "transition-colors duration-150",
              "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30",
              isActive ? "text-white" : "text-white/75 hover:text-white",
            )}
          >
            <FolderIcon
              aria-hidden="true"
              weight={isActive ? "fill" : "regular"}
              className={cn(
                "size-4 shrink-0 text-sky-300",
                !isActive && "opacity-70",
              )}
            />
            <span className="min-w-0 truncate text-sm font-medium">
              {getRepositoryName(repository)}
            </span>
            <CaretRight
              aria-hidden="true"
              weight="bold"
              className={cn(
                "size-3 shrink-0 text-white/50 opacity-0 transition-[transform,opacity] duration-150 group-hover/repo:opacity-100",
                isExpanded && "rotate-90",
              )}
            />
          </button>
        </TooltipTrigger>
        <TooltipContent side="right">
          {getRepositoryName(repository)}
        </TooltipContent>
      </Tooltip>

      <div className="flex shrink-0 items-center gap-1">
        {isActive && isExpanded && onCreateSession && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => {
                  void onCreateSession();
                }}
                disabled={isCreatingSession}
                aria-label="New worktree"
                data-testid="create-session-button"
                className="flex size-6 items-center justify-center rounded text-white/60 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30"
              >
                <Plus aria-hidden="true" className="size-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top">New worktree</TooltipContent>
          </Tooltip>
        )}
      </div>
    </div>
  );
}

export const ProjectRow = React.memo(ProjectRowImpl);
