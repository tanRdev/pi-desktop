import type {
  FollowUpQueueState,
  MentionSuggestion,
  ProviderSnapshot,
  SlashSuggestion,
} from "@pi-desktop/shared";
import {
  Button,
  cn,
  PromptInput,
  PromptInputAction,
  PromptInputActions,
  PromptInputTextarea,
} from "@pi-desktop/ui";
import * as React from "react";
import { Loader } from "@/components/ui/loader";
import { Paperclip } from "@/components/ui/phosphor-icons";
import PromptAutocomplete from "@/components/ui/prompt-autocomplete";
import { Attachments, useAttachments } from "./prompt-dock/attachments";
import { CharacterCounter } from "./prompt-dock/character-counter";
import { ContextGauge } from "./prompt-dock/context-gauge";
import { FollowUpQueue } from "./prompt-dock/follow-up-queue";
import { ModelPicker } from "./prompt-dock/model-picker";
import {
  type PromptMode,
  PromptModeSwitch,
} from "./prompt-dock/prompt-mode-switch";
import { SendButton } from "./prompt-dock/send-button";
import { usePromptDockDisplay } from "./prompt-dock/use-prompt-dock-display";
import { usePromptDockInput } from "./prompt-dock/use-prompt-dock-input";

export type { PromptMode };

/**
 * Follow-up queue + steer props for the prompt dock (issue #10). Kept as
 * one bundle so the workspace shell layers forward a single prop.
 */
export interface FollowUpDockProps {
  followUpQueue?: FollowUpQueueState;
  supportsSteer?: boolean;
  onSteer?: () => void | Promise<void>;
  onEditFollowUp?: (itemId: string, text: string) => void;
  onDeleteFollowUp?: (itemId: string) => void;
  onMoveFollowUp?: (itemId: string, offset: -1 | 1) => void;
  onToggleFollowUpPaused?: () => void;
  onRetryFollowUp?: (itemId: string) => void;
  onSteerFollowUp?: (itemId: string) => void | Promise<void>;
}

export interface PromptDockProps extends FollowUpDockProps {
  draft: string;
  onDraftChange: (draft: string) => void;
  onSend: () => void | Promise<void>;
  onCancelPrompt: () => void | Promise<void>;
  activeThreadId: string | null;
  canSend: boolean;
  isVisible: boolean;
  isPromptExecuting: boolean;
  autocompleteSuggestions: (SlashSuggestion | MentionSuggestion)[];
  autocompleteSelectedIndex: number;
  onAutocompleteSelect: (
    suggestion: SlashSuggestion | MentionSuggestion,
  ) => void;
  onAutocompleteHover: (index: number) => void;
  onPromptKeyDown: React.KeyboardEventHandler<HTMLTextAreaElement>;
  displayAgentStatus?: string;
  providerSnapshots: ProviderSnapshot[];
  /** Pi has no account to answer with; sending asks to sign in instead. */
  isSignedOut?: boolean;
  currentModelValue: string;
  contextUsage?: {
    tokens: number | null;
    contextWindow: number;
    percent: number | null;
  } | null;
  isSwitchingModel: boolean;
  promptMode?: PromptMode;
  onPromptModeChange?: (mode: PromptMode) => void;
  onModelMenuOpenChange?: (open: boolean) => void | Promise<void>;
  onModelSelection: (
    event: React.ChangeEvent<HTMLSelectElement>,
  ) => void | Promise<void>;
  onConnectProvider?: (providerId?: string) => void;
  favoriteModels?: string[];
  onToggleFavorite?: (modelValue: string) => void;
}

export function PromptDock({
  draft,
  onDraftChange,
  onSend,
  onCancelPrompt,
  activeThreadId,
  canSend,
  isVisible,
  isPromptExecuting,
  autocompleteSuggestions,
  autocompleteSelectedIndex,
  onAutocompleteSelect,
  onAutocompleteHover,
  onPromptKeyDown,
  displayAgentStatus: _displayAgentStatus,
  providerSnapshots,
  isSignedOut = false,
  currentModelValue,
  contextUsage = null,
  isSwitchingModel,
  promptMode = "build",
  onPromptModeChange,
  onModelMenuOpenChange,
  onModelSelection,
  onConnectProvider,
  favoriteModels = [],
  onToggleFavorite,
  followUpQueue,
  supportsSteer = false,
  onSteer,
  onEditFollowUp,
  onDeleteFollowUp,
  onMoveFollowUp,
  onToggleFollowUpPaused,
  onRetryFollowUp,
  onSteerFollowUp,
}: PromptDockProps) {
  const [isFocused, setIsFocused] = React.useState(false);
  const hasActiveThread = activeThreadId !== null;
  // Slash commands work without an account.
  const needsSignIn = isSignedOut && !draft.trimStart().startsWith("/");

  const { uploadedFiles, imageFiles, handlePickFiles, handleRemoveFile } =
    useAttachments(draft, onDraftChange, activeThreadId);

  const {
    mergedSuggestions,
    autocompleteVisible,
    handleAutocompleteSelect,
    currentModelDisplay,
    currentContextWindow,
    currentContextTokens,
    currentContextPercentage,
  } = usePromptDockDisplay({
    draft,
    activeThreadId,
    autocompleteSuggestions,
    onDraftChange,
    onAutocompleteSelect,
    providerSnapshots,
    currentModelValue,
    contextUsage,
  });

  const { handleImagePaste, handleSubmit, handleStop, handlePromptKeyDown } =
    usePromptDockInput({
      activeThreadId,
      draft,
      isPromptExecuting,
      autocompleteVisible,
      onDraftChange,
      onSend: needsSignIn ? () => onConnectProvider?.() : onSend,
      onCancelPrompt,
      onPromptKeyDown,
    });

  return (
    <div
      aria-hidden={!isVisible}
      className={cn(
        "relative mx-auto w-full max-w-3xl overflow-visible rounded-2xl border border-white/[0.1] bg-[var(--color-bg-secondary)] shadow-[0_8px_24px_rgba(0,0,0,0.25)] select-none",
        "transition-[max-height,opacity,border-color] duration-[var(--duration-slow)] ease-out focus-within:border-white/[0.2]",
        isVisible
          ? "mb-4 max-h-[42rem]"
          : "max-h-0 overflow-hidden border-0 opacity-0",
      )}
    >
      <div
        className={cn(
          "relative w-full transition-[transform,opacity] duration-[var(--duration-slow)] ease-out select-none",
          isVisible
            ? "translate-y-0 opacity-100"
            : "translate-y-2 opacity-0 pointer-events-none",
        )}
      >
        <PromptAutocomplete
          visible={autocompleteVisible}
          suggestions={mergedSuggestions}
          selectedIndex={autocompleteSelectedIndex}
          onSelect={handleAutocompleteSelect}
          onHover={onAutocompleteHover}
          className="absolute bottom-full left-0 right-0 z-20 mb-2"
        />

        <PromptInput
          value={draft}
          onValueChange={onDraftChange}
          onSubmit={handleSubmit}
          className="px-3 pb-3 pt-3.5"
        >
          <FollowUpQueue
            queue={followUpQueue}
            supportsSteer={supportsSteer}
            onEdit={(itemId, text) => onEditFollowUp?.(itemId, text)}
            onDelete={(itemId) => onDeleteFollowUp?.(itemId)}
            onMove={(itemId, offset) => onMoveFollowUp?.(itemId, offset)}
            onTogglePaused={() => onToggleFollowUpPaused?.()}
            onRetry={(itemId) => onRetryFollowUp?.(itemId)}
            onSteerItem={(itemId) => void onSteerFollowUp?.(itemId)}
          />

          <Attachments
            uploadedFiles={uploadedFiles}
            imageFiles={imageFiles}
            disabled={!hasActiveThread}
            onPickFiles={handlePickFiles}
            onRemoveFile={handleRemoveFile}
          />

          <PromptInputTextarea
            data-testid="chat-input"
            data-prompt-input=""
            placeholder={
              hasActiveThread
                ? "Ask Pi to inspect, plan, fix, or ship…"
                : "Select a thread to start typing…"
            }
            disabled={!hasActiveThread}
            onKeyDown={handlePromptKeyDown}
            onImagePaste={handleImagePaste}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            className={cn(
              "min-h-[44px] resize-none border-0 bg-transparent px-2 py-0",
              "text-base leading-relaxed text-[var(--color-text-primary)]",
              "placeholder:text-[var(--color-text-tertiary)]",
              "focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:outline-none",
              "disabled:opacity-50",
              isFocused && "placeholder:text-[var(--color-text-quaternary)]",
            )}
          />

          <PromptInputActions className="mt-2 flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <PromptInputAction tooltip="Attach files">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={!hasActiveThread}
                  onClick={() => void handlePickFiles()}
                  aria-label="Attach files"
                  className="size-8 rounded-lg text-white/65 hover:bg-white/[0.08] hover:text-white"
                >
                  <Paperclip className="size-5" />
                </Button>
              </PromptInputAction>

              <PromptModeSwitch
                mode={promptMode}
                disabled={!hasActiveThread}
                onChange={onPromptModeChange}
              />

              <ModelPicker
                providerSnapshots={providerSnapshots}
                currentModelValue={currentModelValue}
                isSwitchingModel={isSwitchingModel}
                isSignedOut={isSignedOut}
                disabled={!hasActiveThread}
                favoriteModels={favoriteModels}
                onModelSelection={onModelSelection}
                onModelMenuOpenChange={onModelMenuOpenChange}
                onConnectProvider={onConnectProvider}
                onToggleFavorite={onToggleFavorite}
              />
            </div>

            <div className="flex items-center gap-[var(--space-3)]">
              {isSwitchingModel ? <Loader label="Switching" /> : null}

              {currentContextWindow != null &&
              currentContextPercentage !== null ? (
                <ContextGauge
                  tokens={currentContextTokens}
                  contextWindow={currentContextWindow}
                  percent={currentContextPercentage}
                  modelDisplayName={currentModelDisplay}
                />
              ) : currentContextWindow != null ? (
                <CharacterCounter
                  tokens={currentContextTokens}
                  contextWindow={currentContextWindow}
                />
              ) : null}

              <SendButton
                isPromptExecuting={isPromptExecuting}
                canSend={canSend}
                draft={draft}
                onSubmit={handleSubmit}
                onStop={handleStop}
                supportsSteer={supportsSteer}
                onSteer={onSteer ? () => void onSteer() : undefined}
              />
            </div>
          </PromptInputActions>
        </PromptInput>
      </div>
    </div>
  );
}
