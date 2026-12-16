import {
  cn,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@pi-desktop/ui";
import type * as React from "react";
import { SidebarSimple, TerminalWindow } from "@/components/ui/phosphor-icons";
import type {
  ContextSurfaceKey,
  ContextWindow,
} from "@/features/workspace/workspace-pane-state";
import { getTrafficLightInset } from "@/lib/title-bar-layout";
import { GitSplitButton } from "./title-bar/git-split-button";
import { TitleBarTabs } from "./title-bar/title-bar-tabs";

const EMPTY_CONTEXT_WINDOWS: ContextWindow[] = [];

const MAC_WINDOW_BUTTONS_WIDTH = 80;

function TitleBarIconButton({
  label,
  tooltip,
  isActive = false,
  className,
  onClick,
  children,
}: {
  label: string;
  tooltip: string;
  isActive?: boolean;
  className?: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            data-no-drag="true"
            onClick={onClick}
            aria-label={label}
            className={cn(
              "flex size-7 shrink-0 items-center justify-center rounded-md",
              "transition-colors duration-150",
              "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30",
              isActive
                ? "bg-white/[0.06] text-white/80"
                : "text-white/60 hover:bg-white/[0.06] hover:text-white/80",
              className,
            )}
          >
            {children}
          </button>
        </TooltipTrigger>
        <TooltipContent side="bottom">{tooltip}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export interface TitleBarProps {
  platform: string | null;
  onAgentGitAction?: (prompt: string) => void;
  hasActiveThread?: boolean;
  hasRepository?: boolean;
  isSidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
  hasChangesToCommit?: boolean;
  hasCommitsToPush?: boolean;
  isPromptExecuting?: boolean;
  contextSwitchPhase?: "idle" | "switching" | "cancelled";
  onToggleTerminal?: () => void;
  isTerminalVisible?: boolean;
  activeThreadId?: string | null;
  activeThreadTitle?: string | null;
  contextWindows?: ContextWindow[];
  selectedContextSurface?: ContextSurfaceKey | null;
  onSelectContextSurface?: (surfaceKey: ContextSurfaceKey | null) => void;
  onCloseFileWindow?: (windowId: string) => void;
}

export function TitleBar({
  platform,
  onAgentGitAction,
  hasActiveThread = false,
  hasRepository = true,
  isSidebarCollapsed = false,
  onToggleSidebar,
  hasChangesToCommit = false,
  hasCommitsToPush = false,
  isPromptExecuting = false,
  contextSwitchPhase = "idle",
  onToggleTerminal,
  isTerminalVisible = false,
  activeThreadId,
  activeThreadTitle,
  contextWindows = EMPTY_CONTEXT_WINDOWS,
  selectedContextSurface,
  onSelectContextSurface,
  onCloseFileWindow,
}: TitleBarProps) {
  // With the sidebar hidden, this bar sits under the macOS window buttons.
  const leftInset =
    platform === "darwin" && isSidebarCollapsed
      ? MAC_WINDOW_BUTTONS_WIDTH
      : getTrafficLightInset(platform);

  return (
    <div
      data-drag-region="true"
      className="flex h-11 shrink-0 items-center justify-between gap-4 border-b border-white/[0.06] px-4 select-none"
      style={{ paddingLeft: leftInset }}
    >
      <div className="flex min-w-0 items-center gap-2">
        {onToggleSidebar ? (
          <TitleBarIconButton
            label={isSidebarCollapsed ? "Show sidebar" : "Hide sidebar"}
            tooltip={`${isSidebarCollapsed ? "Show" : "Hide"} sidebar (${platform === "darwin" ? "⌘B" : "Ctrl+B"})`}
            onClick={onToggleSidebar}
          >
            <SidebarSimple className="size-4" />
          </TitleBarIconButton>
        ) : null}
        <TitleBarTabs
          activeThreadId={activeThreadId}
          activeThreadTitle={activeThreadTitle}
          contextWindows={contextWindows}
          selectedContextSurface={selectedContextSurface}
          onSelectContextSurface={onSelectContextSurface}
          onCloseFileWindow={onCloseFileWindow}
        />
      </div>

      <div
        data-slot="titlebar-controls"
        data-no-drag="true"
        className="flex items-center gap-2"
      >
        {contextSwitchPhase === "switching" ? (
          <span
            data-testid="context-switch-status"
            className="text-xs font-medium tracking-wide text-white/55"
          >
            Switching…
          </span>
        ) : null}
        {hasRepository ? (
          <GitSplitButton
            onAgentGitAction={onAgentGitAction}
            hasActiveThread={hasActiveThread}
            hasChangesToCommit={hasChangesToCommit}
            hasCommitsToPush={hasCommitsToPush}
            isPromptExecuting={isPromptExecuting}
          />
        ) : null}
        {onToggleTerminal ? (
          <TitleBarIconButton
            label={isTerminalVisible ? "Close terminal" : "Open terminal"}
            tooltip="Terminal"
            isActive={isTerminalVisible}
            className="border border-white/[0.06]"
            onClick={onToggleTerminal}
          >
            <TerminalWindow className="size-4" />
          </TitleBarIconButton>
        ) : null}
      </div>
    </div>
  );
}
