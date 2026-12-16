import { Button } from "@pi-desktop/ui";
import {
  FolderPlus,
  ICON_SIZE_SM,
  Pi,
  Plus,
} from "@/components/ui/phosphor-icons";

export interface WorkspaceEmptyStateProps {
  hasRepository: boolean;
  activeWorktreeId: string | null;
  onAddRepository: () => void | Promise<void>;
  onCreateWorktree: () => void | Promise<void>;
  onCreateThread: (worktreeId: string) => string | Promise<string>;
}

/** Shown in the main pane when no thread or file is open. */
export function WorkspaceEmptyState({
  hasRepository,
  activeWorktreeId,
  onAddRepository,
  onCreateWorktree,
  onCreateThread,
}: WorkspaceEmptyStateProps) {
  const content = !hasRepository
    ? {
        title: "Add a repository to get started",
        body: "Pi works inside a Git repository on this Mac. Pick a folder, then start a thread to ask questions or make changes.",
        action: "Add a repository",
        Icon: FolderPlus,
        run: () => void onAddRepository(),
      }
    : activeWorktreeId
      ? {
          title: "No thread open",
          body: "Pick a thread in the sidebar, or start a new one in this worktree.",
          action: "New thread",
          Icon: Plus,
          run: () => void onCreateThread(activeWorktreeId),
        }
      : {
          title: "No worktree open",
          body: "Pick a worktree in the sidebar, or create one to start working.",
          action: "New worktree",
          Icon: Plus,
          run: () => void onCreateWorktree(),
        };

  return (
    <div
      data-testid="workspace-empty-state"
      className="flex h-full w-full items-center justify-center px-6"
    >
      <div className="flex max-w-sm flex-col items-center gap-5 text-center">
        <div className="flex size-12 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-white/70">
          <Pi className="size-6" />
        </div>
        <div className="flex flex-col gap-1.5">
          <h1 className="text-md font-medium text-white/90">{content.title}</h1>
          <p className="text-base leading-relaxed text-white/60">
            {content.body}
          </p>
        </div>
        <Button
          type="button"
          data-testid="workspace-empty-action"
          onClick={content.run}
        >
          <content.Icon className={ICON_SIZE_SM} />
          {content.action}
        </Button>
      </div>
    </div>
  );
}
