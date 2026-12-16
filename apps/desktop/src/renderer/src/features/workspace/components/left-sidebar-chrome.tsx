import { cn } from "@pi-desktop/ui";
import {
  ChatsCircle,
  Folder,
  FolderPlus,
  GitBranch,
  MagnifyingGlass,
  NotePencil,
} from "@/components/ui/phosphor-icons";
import type { SidebarTab } from "./use-left-sidebar-layout";

const SIDEBAR_TABS = [
  { id: "workspaces", label: "Threads", Icon: ChatsCircle },
  { id: "git", label: "Git", Icon: GitBranch },
  { id: "files", label: "Files", Icon: Folder },
] as const;

const ACTION_CLASS_NAME = cn(
  "flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-sm text-white/75",
  "transition-colors duration-150 hover:bg-white/[0.06] hover:text-white",
  "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30",
  "disabled:pointer-events-none disabled:opacity-40",
);

export interface LeftSidebarActionsProps {
  /** Undefined while no worktree is open to hold a new thread. */
  onNewThread?: () => void;
}

/** The two things people open the sidebar for, always in the same place. */
export function LeftSidebarActions({ onNewThread }: LeftSidebarActionsProps) {
  return (
    <div className="flex shrink-0 flex-col gap-0.5 px-2 pb-2">
      <button
        type="button"
        data-testid="sidebar-new-thread"
        disabled={!onNewThread}
        onClick={onNewThread}
        className={ACTION_CLASS_NAME}
      >
        <NotePencil
          aria-hidden="true"
          className="size-4 shrink-0 text-[var(--color-accent)]"
        />
        New thread
      </button>
      <button
        type="button"
        data-testid="sidebar-search"
        onClick={() =>
          window.dispatchEvent(new CustomEvent("pi:thread-search:open"))
        }
        className={ACTION_CLASS_NAME}
      >
        <MagnifyingGlass
          aria-hidden="true"
          className="size-4 shrink-0 text-white/60"
        />
        Search threads
      </button>
    </div>
  );
}

export interface LeftSidebarTabsProps {
  activeTab: SidebarTab;
  onSelectTab: (tab: SidebarTab) => void;
}

export function LeftSidebarTabs({
  activeTab,
  onSelectTab,
}: LeftSidebarTabsProps) {
  return (
    <div className="shrink-0 px-3 pb-2">
      <div
        data-no-drag="true"
        className="flex w-full items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5"
        role="tablist"
        aria-label="Sidebar tabs"
      >
        {SIDEBAR_TABS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              data-testid={`sidebar-tab-${id}`}
              onClick={() => onSelectTab(id)}
              className={cn(
                "flex h-7 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md px-1.5 text-sm font-medium",
                "transition-colors duration-150",
                "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30",
                isActive
                  ? "bg-white/[0.1] text-white shadow-sm"
                  : "text-white/60 hover:text-white/85",
              )}
            >
              <Icon
                aria-hidden="true"
                weight={isActive ? "fill" : "regular"}
                className="size-4 shrink-0"
              />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export interface LeftSidebarAddWorkspaceButtonProps {
  onAddWorkspace: () => void;
}

export function LeftSidebarAddWorkspaceButton({
  onAddWorkspace,
}: LeftSidebarAddWorkspaceButtonProps) {
  return (
    <div className="shrink-0 border-t border-white/[0.06] p-2">
      <button
        type="button"
        onClick={onAddWorkspace}
        className={ACTION_CLASS_NAME}
      >
        <FolderPlus
          aria-hidden="true"
          className="size-4 shrink-0 text-sky-300/80"
        />
        Add repository
      </button>
    </div>
  );
}
