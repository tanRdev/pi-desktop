import type {
  AgentMessageSnapshot,
  AgentSnapshot,
  MentionSuggestion,
  ProviderSnapshot,
  ShellAgentMode,
  SlashSuggestion,
} from "@pi-desktop/shared";
import * as React from "react";
import { SignInCard } from "@/features/sign-in/sign-in-card";
import type {
  ContextSurfaceKey,
  ContextWindow,
} from "@/features/workspace/workspace-pane-state";
import { DEFAULT_UNTITLED_THREAD_TITLE } from "../../../../../thread-title-defaults";
import { CenterFileViewer } from "./center-file-viewer";
import { ChatThreadPanel } from "./chat-thread-panel";
import { MockAgentNotice } from "./mock-agent-notice";
import {
  type FollowUpDockProps,
  PromptDock,
  type PromptMode,
} from "./prompt-dock";
import { TitleBar } from "./title-bar";
import { WorkspaceEmptyState } from "./workspace-empty-state";

export interface WorkspaceShellMainPaneProps {
  platform: string | null;
  activeWorktreeId: string | null;
  activeThreadId: string | null;
  activeThreadTitle: string | null;
  hasActiveThread: boolean;
  hasRepository: boolean;
  isSidebarCollapsed: boolean;
  hasChangesToCommit: boolean;
  hasCommitsToPush: boolean;
  isPromptExecuting: boolean;
  contextSwitchPhase?: "idle" | "switching" | "cancelled";
  isTerminalVisible: boolean;
  draft: string;
  canSend: boolean;
  autocompleteSuggestions: (SlashSuggestion | MentionSuggestion)[];
  autocompleteSelectedIndex: number;
  displayAgentStatus: string;
  agentMode: ShellAgentMode;
  isSignedOut?: boolean;
  providerSnapshots: ProviderSnapshot[];
  currentModelValue: string;
  contextUsage: AgentSnapshot["contextUsage"];
  isSwitchingModel: boolean;
  isPromptVisible: boolean;
  promptMode: PromptMode;
  threadMessages: AgentMessageSnapshot[];
  threadLastError: string | null;
  contextWindows: ContextWindow[];
  selectedContextSurface: ContextSurfaceKey | null;
  selectedFileWindow: Extract<ContextWindow, { kind: "file" }> | null;
  targetMessageId: string | null;
  onTargetMessageNavigated: (messageId: string) => void;
  onAddRepository: () => void | Promise<void>;
  onCreateWorktree: () => void | Promise<void>;
  onCreateThread: (worktreeId: string) => string | Promise<string>;
  onToggleSidebar: () => void;
  onToggleTerminal: () => void;
  onSelectContextSurface: (surfaceKey: ContextSurfaceKey | null) => void;
  onCloseFileWindow: (windowId: string) => void;
  onFileContentChange: (windowId: string, content: string) => void;
  onFileSave: (windowId: string, filePath: string) => void | Promise<void>;
  onDraftChange: (draft: string) => void;
  onSend: () => void | Promise<void>;
  onRetryLastUserMessage?: (text: string) => void;
  onResubmitUserMessage?: (messageId: string, nextText: string) => void;
  onCancelPrompt: () => void | Promise<void>;
  onAutocompleteSelect: (
    suggestion: SlashSuggestion | MentionSuggestion,
  ) => void;
  onAutocompleteHover: (index: number) => void;
  onPromptKeyDown: React.KeyboardEventHandler<HTMLTextAreaElement>;
  onModelMenuOpenChange: (open: boolean) => void | Promise<void>;
  onModelSelection: (
    event: React.ChangeEvent<HTMLSelectElement>,
  ) => void | Promise<void>;
  onPromptModeChange: (mode: PromptMode) => void;
  onConnectProvider?: (providerId?: string) => void;
  favoriteModels?: string[];
  onToggleFavorite?: (modelValue: string) => void;
  onAgentGitAction?: (prompt: string) => void;
  followUpProps?: FollowUpDockProps;
}

function WorkspaceShellMainPaneImpl({
  platform,
  activeWorktreeId,
  activeThreadId,
  activeThreadTitle,
  hasActiveThread,
  hasRepository,
  isSidebarCollapsed,
  hasChangesToCommit,
  hasCommitsToPush,
  isPromptExecuting,
  contextSwitchPhase = "idle",
  isTerminalVisible,
  draft,
  canSend,
  autocompleteSuggestions,
  autocompleteSelectedIndex,
  displayAgentStatus,
  agentMode,
  isSignedOut,
  providerSnapshots,
  currentModelValue,
  contextUsage,
  isSwitchingModel,
  isPromptVisible,
  promptMode,
  threadMessages,
  threadLastError,
  contextWindows,
  selectedContextSurface,
  selectedFileWindow,
  targetMessageId,
  onTargetMessageNavigated,
  onAddRepository,
  onCreateWorktree,
  onCreateThread,
  onToggleSidebar,
  onToggleTerminal,
  onSelectContextSurface,
  onCloseFileWindow,
  onFileContentChange,
  onFileSave,
  onDraftChange,
  onSend,
  onRetryLastUserMessage,
  onResubmitUserMessage,
  onCancelPrompt,
  onAutocompleteSelect,
  onAutocompleteHover,
  onPromptKeyDown,
  onModelMenuOpenChange,
  onModelSelection,
  onPromptModeChange,
  onConnectProvider,
  favoriteModels,
  onToggleFavorite,
  onAgentGitAction,
  followUpProps,
}: WorkspaceShellMainPaneProps) {
  return (
    <>
      <TitleBar
        platform={platform}
        onAgentGitAction={onAgentGitAction}
        hasActiveThread={hasActiveThread}
        hasRepository={hasRepository}
        isSidebarCollapsed={isSidebarCollapsed}
        onToggleSidebar={onToggleSidebar}
        hasChangesToCommit={hasChangesToCommit}
        hasCommitsToPush={hasCommitsToPush}
        isPromptExecuting={isPromptExecuting}
        contextSwitchPhase={contextSwitchPhase}
        onToggleTerminal={onToggleTerminal}
        isTerminalVisible={isTerminalVisible}
        activeThreadId={activeThreadId}
        activeThreadTitle={activeThreadTitle}
        contextWindows={contextWindows}
        selectedContextSurface={selectedContextSurface}
        onSelectContextSurface={onSelectContextSurface}
        onCloseFileWindow={onCloseFileWindow}
      />
      <div className="flex min-h-0 flex-1 overflow-hidden select-none">
        <div
          data-testid="workspace-chat-panel"
          className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden select-none"
        >
          <div className="relative min-h-0 flex-1 overflow-hidden">
            {selectedFileWindow ? (
              <CenterFileViewer
                activeWorktreeId={activeWorktreeId}
                windowId={selectedFileWindow.id}
                filePath={selectedFileWindow.filePath}
                isDirty={selectedFileWindow.isDirty}
                isReadOnly={selectedFileWindow.isReadOnly}
                onContentChange={onFileContentChange}
                onFileSave={onFileSave}
              />
            ) : hasActiveThread ? (
              <ChatThreadPanel
                key={activeThreadId ?? "thread"}
                threadId={activeThreadId}
                threadTitle={activeThreadTitle ?? DEFAULT_UNTITLED_THREAD_TITLE}
                messages={threadMessages}
                isStreaming={isPromptExecuting}
                lastError={threadLastError}
                targetMessageId={targetMessageId}
                onTargetMessageNavigated={onTargetMessageNavigated}
                onRetryLastUserMessage={onRetryLastUserMessage}
                onResubmitUserMessage={onResubmitUserMessage}
                className="tab-content-enter h-full"
              />
            ) : (
              <WorkspaceEmptyState
                hasRepository={hasRepository}
                activeWorktreeId={activeWorktreeId}
                onAddRepository={onAddRepository}
                onCreateWorktree={onCreateWorktree}
                onCreateThread={onCreateThread}
              />
            )}
          </div>

          <div className="shrink-0 px-4">
            {selectedFileWindow === null &&
            isPromptVisible &&
            agentMode === "mock" ? (
              <MockAgentNotice />
            ) : null}
            {selectedFileWindow === null && isPromptVisible && isSignedOut ? (
              <SignInCard onSignIn={(id) => onConnectProvider?.(id)} />
            ) : null}
            {selectedFileWindow === null ? (
              <PromptDock
                draft={draft}
                onDraftChange={onDraftChange}
                onSend={onSend}
                onCancelPrompt={onCancelPrompt}
                activeThreadId={activeThreadId}
                canSend={canSend}
                isVisible={isPromptVisible}
                isPromptExecuting={isPromptExecuting}
                autocompleteSuggestions={autocompleteSuggestions}
                autocompleteSelectedIndex={autocompleteSelectedIndex}
                onAutocompleteSelect={onAutocompleteSelect}
                onAutocompleteHover={onAutocompleteHover}
                onPromptKeyDown={onPromptKeyDown}
                displayAgentStatus={displayAgentStatus}
                providerSnapshots={providerSnapshots}
                isSignedOut={isSignedOut}
                currentModelValue={currentModelValue}
                contextUsage={contextUsage}
                isSwitchingModel={isSwitchingModel}
                promptMode={promptMode}
                onPromptModeChange={onPromptModeChange}
                onModelMenuOpenChange={onModelMenuOpenChange}
                onModelSelection={onModelSelection}
                onConnectProvider={onConnectProvider}
                favoriteModels={favoriteModels}
                onToggleFavorite={onToggleFavorite}
                {...followUpProps}
              />
            ) : null}
          </div>
        </div>
      </div>
    </>
  );
}

export const WorkspaceShellMainPane = React.memo(WorkspaceShellMainPaneImpl);
