import type { AgentMessageSnapshot } from "@pi-desktop/shared";
import { cn } from "@pi-desktop/ui";
import * as React from "react";
import { EnhancedMessage } from "@/components/ui/enhanced-message";
import { FeedbackBar } from "@/components/ui/feedback-bar";
import { SystemMessage } from "@/components/ui/system-message";
import { Tool, type ToolPart } from "@/components/ui/tool";
import type { ChatThreadTurn } from "./chat/chat-thread-turns";
import { FileChangeSummary } from "./chat/file-change-summary";
import { summarizeFileChanges } from "./chat/file-changes";
import { InlineMessageEditor, MessageActions } from "./chat/message-actions";
import { MessageTimestamp } from "./chat/message-timestamp";
import { TokenCount } from "./chat/token-count";
import { ToolCallRollup } from "./chat/tool-call-rollup";

type ChatMessageRowProps = {
  message: AgentMessageSnapshot;
  index: number;
  onCopyMessage: (text: string) => void;
  isFailedLastUser?: boolean;
  canEditUser?: boolean;
  isEditing?: boolean;
  onStartEdit?: () => void;
  onCancelEdit?: () => void;
  onSubmitEdit?: (text: string) => void;
  onRetry?: () => void;
  tokens?: number | null;
};

export interface ChatThreadTranscriptTurnProps {
  turn: ChatThreadTurn;
  onCopyMessage: (text: string) => void;
  getMessageTokens?: (messageId: string) => number | null | undefined;
  isFailedLastUser?: boolean;
  onRetryLastUserMessage?: (text: string) => void;
  onResubmitUserMessage?: (messageId: string, nextText: string) => void;
}

type ToolState = "input-streaming" | "output-available" | "output-error";

function getToolState(message: AgentMessageSnapshot): ToolState {
  switch (message.status) {
    case "error":
      return "output-error";
    case "streaming":
      return "input-streaming";
    default:
      return "output-available";
  }
}

function buildToolPart(message: AgentMessageSnapshot): ToolPart {
  const toolNameMatch = /^tool:([^:]+):/.exec(message.id);
  const hasContent = message.text && message.text.trim().length > 0;

  return {
    type: toolNameMatch?.[1] ?? "workspace.tool",
    state: getToolState(message),
    output: hasContent ? { transcript: message.text } : undefined,
    errorText: message.status === "error" ? message.text : undefined,
  };
}

interface ChatMessageBodyProps {
  message: AgentMessageSnapshot;
  index: number;
}

function ChatMessageBody({ message, index }: ChatMessageBodyProps) {
  switch (message.role) {
    case "system":
      return (
        <EnhancedMessage
          id={message.id}
          messageRole="system"
          content={message.text}
          status={message.status}
          error={message.status === "error" ? message.text : undefined}
          animationIndex={index}
        />
      );
    case "tool":
      return (
        <EnhancedMessage
          id={message.id}
          messageRole="tool"
          content={message.text}
          status={message.status}
          toolPart={buildToolPart(message)}
          animationIndex={index}
        />
      );
    case "user":
      if (!message.text?.trim()) return null;
      return (
        <EnhancedMessage
          id={message.id}
          messageRole="user"
          content={message.text}
          status={message.status}
          animationIndex={index}
        />
      );
    default:
      if (message.status === "error") {
        return (
          <SystemMessage tone="error" title="Error">
            {message.text || "Pi failed to complete the response."}
          </SystemMessage>
        );
      }

      if (!message.text?.trim() && message.status !== "streaming") return null;
      return (
        <EnhancedMessage
          id={message.id}
          messageRole="assistant"
          content={message.text || ""}
          isMarkdown={true}
          status={message.status}
          animationIndex={index}
        />
      );
  }
}

const MemoizedChatMessageBody = React.memo(ChatMessageBody);

/** Details and actions stay out of the way until a message is pointed at. */
const REVEAL_ON_HOVER =
  "opacity-0 transition-opacity duration-[var(--duration-fast)] group-hover:opacity-100 focus-within:opacity-100";

const ChatMessageRow = React.memo(function ChatMessageRow({
  message,
  index,
  onCopyMessage,
  isFailedLastUser,
  canEditUser,
  isEditing,
  onStartEdit,
  onCancelEdit,
  onSubmitEdit,
  onRetry,
  tokens,
}: ChatMessageRowProps) {
  const isSystem = message.role === "system";
  const isTool = message.role === "tool";
  const isAssistant = message.role === "assistant";
  const isUser = message.role === "user";

  const showUserActions = isUser && !isEditing && Boolean(message.text?.trim());
  const showAssistantFooter =
    isAssistant &&
    message.status === "complete" &&
    Boolean(message.text?.trim());

  return (
    <div
      className={cn(
        "group flex w-full flex-col px-0 py-2",
        isUser && "justify-end items-end pt-5",
        isAssistant && "justify-start items-start",
        (isSystem || isTool) && "justify-center items-center",
        "stagger-item",
      )}
      style={{ animationDelay: `${(index % 8) * 30}ms` }}
    >
      <div
        className={cn(
          "min-w-0 flex flex-col gap-1 w-full max-w-3xl mx-auto px-6",
          isUser && "items-end",
          isAssistant && "items-start",
          (isSystem || isTool) && "items-center",
        )}
      >
        <div
          className={cn(
            "w-full text-base leading-relaxed",
            isUser && "text-white/90",
            isAssistant && "text-white/85",
            (isSystem || isTool) && "text-white/55",
          )}
        >
          {isUser && isEditing && onSubmitEdit && onCancelEdit ? (
            <InlineMessageEditor
              initialText={message.text}
              onCancel={onCancelEdit}
              onSubmit={onSubmitEdit}
            />
          ) : (
            <MemoizedChatMessageBody message={message} index={index} />
          )}
        </div>

        {showUserActions ? (
          <div className="-mb-4 flex w-full items-center justify-end gap-2">
            <MessageActions
              text={message.text}
              canRetry={isFailedLastUser}
              onRetry={onRetry}
              canEdit={canEditUser}
              onStartEdit={onStartEdit}
              align="end"
            />
            <MessageTimestamp
              timestamp={message.timestamp}
              className={REVEAL_ON_HOVER}
            />
          </div>
        ) : null}

        {showAssistantFooter ? (
          <div
            className={cn(
              "-mb-2 flex w-full items-center gap-2",
              REVEAL_ON_HOVER,
            )}
          >
            <FeedbackBar
              className="-ml-1 pt-0"
              onCopy={() => onCopyMessage(message.text)}
            />
            <MessageTimestamp timestamp={message.timestamp} />
            <TokenCount tokens={tokens} />
          </div>
        ) : null}
      </div>
    </div>
  );
});

export const ChatThreadTranscriptTurn = React.memo(
  function ChatThreadTranscriptTurn({
    turn,
    onCopyMessage,
    getMessageTokens,
    isFailedLastUser,
    onRetryLastUserMessage,
    onResubmitUserMessage,
  }: ChatThreadTranscriptTurnProps) {
    const [editingMessageId, setEditingMessageId] = React.useState<
      string | null
    >(null);

    const toolMessages = turn.messages.filter(
      (message) => message.role === "tool",
    );
    const useToolRollup = toolMessages.length > 3;
    // Unique successful file changes only: failed writes never count
    // and repeated writes to one file are reported once (issue #12).
    const fileChangeSummary = summarizeFileChanges(toolMessages);

    let runningIndex = 0;
    let toolRollupRendered = false;
    const renderMessage = (message: AgentMessageSnapshot) => {
      const index = runningIndex++;
      const isTurnUserMessage =
        message.role === "user" && message.id === turn.userMessage?.id;
      const isUserRetryTarget = Boolean(isFailedLastUser) && isTurnUserMessage;
      const canEditUser = isTurnUserMessage && Boolean(onResubmitUserMessage);

      return (
        <ChatMessageRow
          key={message.id}
          message={message}
          index={index}
          onCopyMessage={onCopyMessage}
          isFailedLastUser={isUserRetryTarget}
          canEditUser={canEditUser}
          isEditing={editingMessageId === message.id}
          onStartEdit={
            canEditUser
              ? () => {
                  setEditingMessageId(message.id);
                }
              : undefined
          }
          onCancelEdit={
            canEditUser
              ? () => {
                  setEditingMessageId(null);
                }
              : undefined
          }
          onSubmitEdit={
            canEditUser
              ? (text) => {
                  setEditingMessageId(null);
                  onResubmitUserMessage?.(message.id, text);
                }
              : undefined
          }
          onRetry={
            isUserRetryTarget && turn.userMessage?.text
              ? () => {
                  const text = turn.userMessage?.text;
                  if (text) {
                    onRetryLastUserMessage?.(text);
                  }
                }
              : undefined
          }
          tokens={
            message.role === "assistant"
              ? getMessageTokens?.(message.id)
              : undefined
          }
        />
      );
    };

    return (
      <>
        {turn.userMessage ? renderMessage(turn.userMessage) : null}

        {turn.messages.map((message) => {
          if (message.role === "tool") {
            if (useToolRollup) {
              if (toolRollupRendered) {
                return null;
              }
              toolRollupRendered = true;
              return (
                <div
                  key={`tool-rollup-${turn.id}`}
                  className="mx-auto w-full max-w-3xl px-6"
                >
                  <ToolCallRollup tools={toolMessages} turnId={turn.id} />
                </div>
              );
            }

            return (
              <div key={message.id} className="mx-auto w-full max-w-3xl px-6">
                <Tool
                  key={`${message.id}-${message.status}`}
                  toolPart={buildToolPart(message)}
                  defaultOpen={message.status === "streaming"}
                />
              </div>
            );
          }

          return renderMessage(message);
        })}

        {fileChangeSummary.count > 0 &&
        !turn.isStreaming &&
        turn.lastAssistantTimestamp !== null ? (
          <FileChangeSummary filePaths={fileChangeSummary.filePaths} />
        ) : null}
      </>
    );
  },
);
