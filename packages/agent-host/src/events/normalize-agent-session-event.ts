import type { AgentSessionEvent } from "@earendil-works/pi-coding-agent";

import type { AgentMessageRole, PiDesktopAgentEvent } from "@pi-desktop/shared";

import { getReplyError } from "../pi/pi-reply-error.js";

function isStructuredMessage(value: unknown): value is {
  role: string;
  timestamp: number;
  content?: Array<{ type?: string; text?: string }>;
} {
  return (
    typeof value === "object" &&
    value !== null &&
    "role" in value &&
    "timestamp" in value
  );
}

function toRole(role: string): AgentMessageRole | null {
  // Pi's own "system" messages (Pi 1.x) carry the system prompt and tool
  // changes for the model; they are not part of the chat transcript.
  if (role === "assistant" || role === "user") {
    return role;
  }

  if (role === "toolResult") {
    return "tool";
  }

  return null;
}

function getMessageText(value: unknown): string {
  if (!isStructuredMessage(value) || !Array.isArray(value.content)) {
    return "";
  }

  return value.content
    .flatMap((item) =>
      item && typeof item.text === "string" ? [item.text] : [],
    )
    .join("");
}

function getMessageId(value: unknown): string | null {
  if (!isStructuredMessage(value)) {
    return null;
  }

  const role = toRole(value.role);

  if (!role) {
    return null;
  }

  return `${role}-${value.timestamp}`;
}

export function normalizeAgentSessionEvent(
  event: AgentSessionEvent,
): PiDesktopAgentEvent | null {
  switch (event.type) {
    case "agent_start":
      return { type: "agent_start" };
    case "agent_end":
      return { type: "agent_end" };
    case "turn_start":
      return { type: "turn_start" };
    case "turn_end":
      return { type: "turn_end" };
    case "message_start":
    case "message_end": {
      const role = isStructuredMessage(event.message)
        ? toRole(event.message.role)
        : null;
      const messageId = getMessageId(event.message);

      if (!role || !messageId) {
        return null;
      }

      const errorMessage =
        event.type === "message_end" ? getReplyError(event.message) : null;

      return {
        type: event.type,
        messageId,
        role,
        text: getMessageText(event.message),
        timestamp: event.message.timestamp,
        ...(errorMessage ? { errorMessage } : {}),
      };
    }
    case "message_update": {
      const role = isStructuredMessage(event.message)
        ? toRole(event.message.role)
        : null;
      const messageId = getMessageId(event.message);

      if (!role || !messageId) {
        return null;
      }

      const delta =
        event.assistantMessageEvent.type === "text_delta" ||
        event.assistantMessageEvent.type === "thinking_delta"
          ? event.assistantMessageEvent.delta
          : undefined;

      return {
        type: "message_update",
        messageId,
        role,
        text: getMessageText(event.message),
        delta,
        timestamp: event.message.timestamp,
      };
    }
    case "tool_execution_start":
      return {
        type: "tool_execution_start",
        toolCallId: event.toolCallId,
        toolName: event.toolName,
        args: event.args,
      };
    case "tool_execution_update":
      return {
        type: "tool_execution_update",
        toolCallId: event.toolCallId,
        toolName: event.toolName,
        args: event.args,
        partialResult: event.partialResult,
      };
    case "tool_execution_end":
      return {
        type: "tool_execution_end",
        toolCallId: event.toolCallId,
        toolName: event.toolName,
        result: event.result,
        isError: event.isError,
      };
    default:
      return null;
  }
}

type StreamingAssistantMessage = {
  messageId: string;
  timestamp: number;
  // Text of each content block by index, as in AssistantMessage.content.
  blocks: string[];
};

function getContentBlockTexts(value: unknown): string[] {
  if (!isStructuredMessage(value) || !Array.isArray(value.content)) {
    return [];
  }

  return value.content.map((item) =>
    item && typeof item.text === "string" ? item.text : "",
  );
}

function getDeltaEvent(
  value: unknown,
): { type: string; contentIndex: number; delta: string } | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }

  const type = Reflect.get(value, "type");
  const contentIndex = Reflect.get(value, "contentIndex");
  const delta = Reflect.get(value, "delta");

  if (
    (type !== "text_delta" && type !== "thinking_delta") ||
    typeof contentIndex !== "number" ||
    typeof delta !== "string"
  ) {
    return null;
  }

  return { type, contentIndex, delta };
}

/**
 * Creates a normalizer that keeps the state needed for Pi's newer event
 * shapes. Use one per Pi session or process:
 *
 * - Pi 0.84+ RPC sends `message_update` with only the delta (no `message`);
 *   updates always belong to the assistant message that last started.
 * - Pi 1.x sends `agent_end` with `willRetry: true` before an automatic
 *   retry, and `agent_settled` once the run is truly over.
 */
export function createAgentSessionEventNormalizer(): (
  event: AgentSessionEvent,
) => PiDesktopAgentEvent | null {
  let streaming: StreamingAssistantMessage | null = null;
  let retryPending = false;

  return (event) => {
    switch (event.type) {
      case "agent_end": {
        if (Reflect.get(event, "willRetry") === true) {
          retryPending = true;
          return null;
        }

        retryPending = false;
        return { type: "agent_end" };
      }
      case "agent_settled": {
        // A retry that was cancelled never sends a final agent_end.
        if (!retryPending) {
          return null;
        }

        retryPending = false;
        return { type: "agent_end" };
      }
      case "message_update": {
        if (isStructuredMessage(Reflect.get(event, "message"))) {
          return normalizeAgentSessionEvent(event);
        }

        const deltaEvent = getDeltaEvent(event.assistantMessageEvent);

        if (!streaming || !deltaEvent) {
          return null;
        }

        if (deltaEvent.type === "text_delta") {
          streaming.blocks[deltaEvent.contentIndex] =
            (streaming.blocks[deltaEvent.contentIndex] ?? "") +
            deltaEvent.delta;
        }

        return {
          type: "message_update",
          messageId: streaming.messageId,
          role: "assistant",
          text: streaming.blocks.join(""),
          delta: deltaEvent.delta,
          timestamp: streaming.timestamp,
        };
      }
      case "message_start": {
        const normalized = normalizeAgentSessionEvent(event);

        if (normalized?.type === "message_start") {
          streaming =
            normalized.role === "assistant"
              ? {
                  messageId: normalized.messageId,
                  timestamp: normalized.timestamp,
                  blocks: getContentBlockTexts(event.message),
                }
              : streaming;
        }

        return normalized;
      }
      case "message_end": {
        const normalized = normalizeAgentSessionEvent(event);

        if (
          normalized?.type === "message_end" &&
          streaming?.messageId === normalized.messageId
        ) {
          streaming = null;
        }

        return normalized;
      }
      default:
        return normalizeAgentSessionEvent(event);
    }
  };
}
