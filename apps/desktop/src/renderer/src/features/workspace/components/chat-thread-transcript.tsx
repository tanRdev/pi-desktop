import type { AgentMessageSnapshot } from "@pi-desktop/shared";
import {
  ChatContainerContent,
  ChatContainerScrollAnchor,
  cn,
} from "@pi-desktop/ui";
import { Skeleton } from "boneyard-js/react";
import type { ActivityIndicatorProps } from "@/components/ui/activity-indicator";
import { SystemMessage } from "@/components/ui/system-message";
import { describeChatError, getChatErrorDetail } from "./chat/chat-error";
import type { ChatThreadTurn } from "./chat/chat-thread-turns";
import { ResponseDivider } from "./chat/response-divider";
import { ChatEmptyState } from "./chat-empty-state";
import { ChatThreadTurnSlot } from "./chat-thread-turn-slot";
import { ChatThreadVirtualTurnList } from "./chat-thread-virtual-turn-list";

function MessageSkeleton() {
  return (
    <div className="flex w-full flex-col px-0 py-2 justify-start items-start">
      <div className="min-w-0 flex flex-col gap-1 w-full max-w-3xl mx-auto px-6">
        <div className="space-y-2 w-full">
          <div className="h-4 w-3/4 bg-white/5" />
          <div className="h-4 w-1/2 bg-white/5" />
        </div>
      </div>
    </div>
  );
}

export interface ChatThreadTranscriptProps {
  messages: AgentMessageSnapshot[];
  turns: ChatThreadTurn[];
  isLoading?: boolean;
  isStreaming: boolean;
  lastError: string | null;
  onCopyMessage: (text: string) => void;
  onRetryLastUserMessage?: (text: string) => void;
  onResubmitUserMessage?: (messageId: string, nextText: string) => void;
  getMessageTokens?: (messageId: string) => number | null | undefined;
  targetMessageId?: string | null;
  threadId?: string | null;
}

export function detectRunningActivities(
  messages: AgentMessageSnapshot[],
): Array<{
  id: string;
  type: ActivityIndicatorProps["type"];
  label: string;
  status: "running";
  details?: string;
}> {
  const activities: Array<{
    id: string;
    type: ActivityIndicatorProps["type"];
    label: string;
    status: "running";
    details?: string;
  }> = [];

  const streamingTools = messages.filter(
    (message) => message.role === "tool" && message.status === "streaming",
  );

  for (const tool of streamingTools) {
    const toolNameMatch = /^tool:([^:]+):/.exec(tool.id);
    const toolName = toolNameMatch?.[1] ?? "tool";
    activities.push({
      id: `streaming-${tool.id}`,
      type: "tool",
      label: toolName,
      status: "running",
      details: "Processing...",
    });
  }

  return activities;
}

function findLastUserMessageText(
  messages: AgentMessageSnapshot[],
): string | null {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message?.role === "user" && message.text.trim()) {
      return message.text;
    }
  }
  return null;
}

export function ChatThreadTranscript({
  messages,
  turns,
  isLoading,
  isStreaming,
  lastError,
  onCopyMessage,
  onRetryLastUserMessage,
  onResubmitUserMessage,
  getMessageTokens,
  targetMessageId,
  threadId,
}: ChatThreadTranscriptProps) {
  const lastTurn = turns.length > 0 ? turns[turns.length - 1] : undefined;
  const completedTurn =
    lastTurn !== undefined && !isStreaming && !lastTurn.isStreaming
      ? lastTurn
      : undefined;
  const hasConversationState =
    messages.length > 0 || isStreaming || lastError !== null;
  const lastUserMessageText = findLastUserMessageText(messages);
  const canRetryLastUser =
    Boolean(onRetryLastUserMessage) &&
    Boolean(lastError) &&
    Boolean(lastUserMessageText);
  const errorPresentation = lastError ? describeChatError(lastError) : null;

  return (
    <ChatContainerContent
      data-testid="chat-transcript"
      className={cn(
        "flex w-full min-h-full flex-1 flex-col px-0 select-text",
        messages.length > 0 && "pt-4 pb-6",
      )}
    >
      {isLoading ? (
        <Skeleton
          name="chat-messages"
          loading={true}
          fixture={[1, 2, 3].map((index) => <MessageSkeleton key={index} />)}
        >
          {null}
        </Skeleton>
      ) : (
        <>
          {!hasConversationState ? <ChatEmptyState /> : null}

          {turns.length > 0 ? (
            <ChatThreadVirtualTurnList
              turns={turns}
              isStreaming={isStreaming}
              targetMessageId={targetMessageId}
              scrollStoreKey={threadId}
              renderTurn={(turn, turnIndex) => (
                <ChatThreadTurnSlot
                  turn={turn}
                  isLastTurn={turnIndex === turns.length - 1}
                  canRetryLastUser={canRetryLastUser}
                  onCopyMessage={onCopyMessage}
                  onRetryLastUserMessage={onRetryLastUserMessage}
                  onResubmitUserMessage={onResubmitUserMessage}
                  getMessageTokens={getMessageTokens}
                />
              )}
            />
          ) : null}

          {lastError && errorPresentation ? (
            <div
              className="mx-auto w-full max-w-3xl space-y-2 px-6 py-2"
              data-testid="chat-error-banner"
            >
              <SystemMessage tone="error" title={errorPresentation.title}>
                <div className="space-y-2">
                  <p
                    data-testid="chat-error-detail"
                    className="break-words text-white/80 select-text"
                  >
                    {getChatErrorDetail(lastError)}
                  </p>
                  <p>{errorPresentation.guidance}</p>
                  {canRetryLastUser && lastUserMessageText ? (
                    <button
                      type="button"
                      data-testid="chat-error-retry"
                      className={cn(
                        "inline-flex h-6 items-center gap-1 rounded-sm border border-white/[0.06] bg-white/[0.01] px-2",
                        "text-xs font-medium tracking-wide text-white/60",
                        "transition-colors duration-[var(--duration-fast)]",
                        "hover:border-white/[0.12] hover:bg-white/[0.06] hover:text-white/80",
                      )}
                      onClick={() =>
                        onRetryLastUserMessage?.(lastUserMessageText)
                      }
                    >
                      Retry last message
                    </button>
                  ) : null}
                </div>
              </SystemMessage>
            </div>
          ) : null}

          {completedTurn?.userMessage &&
          completedTurn.lastAssistantTimestamp !== null ? (
            <ResponseDivider
              userTimestamp={completedTurn.userMessage.timestamp}
              assistantCompletedAt={completedTurn.lastAssistantTimestamp}
            />
          ) : null}

          {hasConversationState ? <ChatContainerScrollAnchor /> : null}
        </>
      )}
    </ChatContainerContent>
  );
}
