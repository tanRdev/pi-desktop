import type {
  GitRepositoryStatus,
  ShellAgentMode,
  ShellGitSnapshot,
} from "@pi-desktop/shared";
import { cn } from "@pi-desktop/ui";
import {
  Brain,
  GitBranch,
  ICON_SIZE_XS,
  PencilSimple,
  Pulse,
  Robot,
  Settings,
} from "@/components/ui/phosphor-icons";
import { useNotifications } from "@/features/notifications/use-notifications";
import { openSettings } from "@/features/settings/open-settings";

import { StatusBarItem } from "./status-bar-item";
import { useStatusBarData } from "./use-status-bar-data";

export interface StatusBarProps {
  gitStatus?: GitRepositoryStatus | null;
  shellGit?: ShellGitSnapshot | null;
  currentModelName?: string | null;
  agentMode?: ShellAgentMode;
  className?: string;
}

/**
 * Bottom-anchored status bar showing branch, change counts, active model
 * (or the mock agent), notifications count, and a settings affordance. Each cell
 * hides itself when its data is unavailable so the bar gracefully shrinks
 * to the items that have meaningful state.
 */
export function StatusBar({
  gitStatus,
  shellGit,
  currentModelName,
  agentMode,
  className,
}: StatusBarProps) {
  // Always subscribe to the notifications center; it returns an empty
  // list when nothing has been pushed which keeps the cell hidden until
  // B6's wiring lights it up.
  const { notifications } = useNotifications();

  const data = useStatusBarData({
    gitStatus,
    shellGit,
    currentModelName,
    agentMode,
    notificationsCount: notifications.length,
  });

  const totalChanges = data.stagedCount + data.unstagedCount;

  return (
    <footer
      data-testid="status-bar"
      className={cn(
        "flex h-6 shrink-0 items-stretch border-t border-white/[0.06]",
        "bg-[var(--shell-sidebar-bg)] text-white/65 select-none",
        className,
      )}
    >
      {data.branchName ? (
        <StatusBarItem
          testId="status-bar-branch"
          icon={<GitBranch className={cn(ICON_SIZE_XS, "text-sky-300")} />}
          label={data.branchName}
          tooltip={`On branch ${data.branchName}`}
          ariaLabel={`Current branch: ${data.branchName}`}
        />
      ) : null}

      {totalChanges > 0 ? (
        <StatusBarItem
          testId="status-bar-changes"
          icon={<PencilSimple className={cn(ICON_SIZE_XS, "text-amber-300")} />}
          label={
            <span className="tabular-nums">
              <span className="text-[var(--color-accent)]/70">
                {data.stagedCount}
              </span>
              <span className="text-white/60">/</span>
              <span className="text-yellow-400/70">{data.unstagedCount}</span>
            </span>
          }
          tooltip={`${data.stagedCount} staged, ${data.unstagedCount} unstaged`}
          ariaLabel={`${data.stagedCount} staged, ${data.unstagedCount} unstaged changes`}
        />
      ) : null}

      <div className="flex-1" />

      {data.isMockAgent ? (
        <StatusBarItem
          testId="status-bar-mock-agent"
          icon={<Robot className={cn(ICON_SIZE_XS, "text-amber-300/80")} />}
          label={<span className="text-amber-200/80">Mock agent</span>}
          onClick={() => openSettings("agent")}
          tooltip="Replies are simulated. Click to set up Pi."
          ariaLabel="Mock agent: replies are simulated. Open Pi settings"
        />
      ) : null}

      {data.activeModel ? (
        <StatusBarItem
          testId="status-bar-model"
          icon={<Brain className={ICON_SIZE_XS} />}
          label={data.activeModel}
          tooltip="Active model"
          ariaLabel={`Active model: ${data.activeModel}`}
        />
      ) : null}

      {data.notificationsCount > 0 ? (
        <StatusBarItem
          testId="status-bar-notifications"
          icon={<Pulse className={ICON_SIZE_XS} />}
          label={
            <span className="tabular-nums">{data.notificationsCount}</span>
          }
          tooltip={`${data.notificationsCount} notification${
            data.notificationsCount === 1 ? "" : "s"
          }`}
          ariaLabel={`${data.notificationsCount} notifications`}
        />
      ) : null}

      <StatusBarItem
        testId="status-bar-settings"
        icon={<Settings className={ICON_SIZE_XS} />}
        onClick={() => openSettings()}
        tooltip="Open settings"
        ariaLabel="Open settings"
      />
    </footer>
  );
}
