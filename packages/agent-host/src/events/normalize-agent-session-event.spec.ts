import type { AgentSessionEvent } from "@earendil-works/pi-coding-agent";
import { describe, expect, it } from "vitest";

import {
  createAgentSessionEventNormalizer,
  normalizeAgentSessionEvent,
} from "./normalize-agent-session-event.js";

const stubUsage = {
  input: 0,
  output: 0,
  cacheRead: 0,
  cacheWrite: 0,
  totalTokens: 0,
  cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
};

function textContent(text: string): { type: "text"; text: string } {
  return { type: "text", text };
}

function makeAssistantMessage(
  timestamp: number,
  contentText?: string | string[],
) {
  const content =
    typeof contentText === "string"
      ? [textContent(contentText)]
      : Array.isArray(contentText)
        ? contentText.map(textContent)
        : [];
  return {
    role: "assistant" as const,
    timestamp,
    content,
    api: "anthropic-messages" as const,
    provider: "anthropic" as const,
    model: "test-model",
    usage: stubUsage,
    stopReason: "stop" as const,
  };
}

function makeToolResultMessage(timestamp: number, contentText: string) {
  return {
    role: "toolResult" as const,
    toolCallId: "tc-stub",
    toolName: "stub",
    content: [textContent(contentText)],
    isError: false,
    timestamp,
  };
}

function makeUserMessage(timestamp: number, contentText: string) {
  return {
    role: "user" as const,
    content: contentText,
    timestamp,
  };
}

function makeTextDeltaEvent(
  delta: string,
): Extract<
  AgentSessionEvent,
  { type: "message_update" }
>["assistantMessageEvent"] & { delta: string } {
  return {
    type: "text_delta",
    contentIndex: 0,
    delta,
    partial: makeAssistantMessage(0),
  };
}

function makeThinkingDeltaEvent(
  delta: string,
): Extract<
  AgentSessionEvent,
  { type: "message_update" }
>["assistantMessageEvent"] & { delta: string } {
  return {
    type: "thinking_delta",
    contentIndex: 0,
    delta,
    partial: makeAssistantMessage(0),
  };
}

function makeToolCallStartEvent(): Extract<
  AgentSessionEvent,
  { type: "message_update" }
>["assistantMessageEvent"] {
  return {
    type: "toolcall_start",
    contentIndex: 0,
    partial: makeAssistantMessage(0),
  };
}

describe("normalizeAgentSessionEvent", () => {
  it("passes through lifecycle events without payload", () => {
    for (const type of [
      "agent_start",
      "agent_end",
      "turn_start",
      "turn_end",
    ] as const) {
      // @ts-expect-error - loop widens union; individual variants lack extra required fields
      const out = normalizeAgentSessionEvent({ type });
      expect(out).toEqual({ type });
    }
  });

  it("normalizes message_start with assistant role and concatenated text", () => {
    const out = normalizeAgentSessionEvent({
      type: "message_start",
      message: makeAssistantMessage(1234, ["hello ", "world"]),
    });

    expect(out).toEqual({
      type: "message_start",
      messageId: "assistant-1234",
      role: "assistant",
      text: "hello world",
      timestamp: 1234,
    });
  });

  it("maps toolResult role to 'tool'", () => {
    const out = normalizeAgentSessionEvent({
      type: "message_end",
      message: makeToolResultMessage(5, "ok"),
    });

    expect(out).toMatchObject({
      type: "message_end",
      role: "tool",
      messageId: "tool-5",
      text: "ok",
    });
  });

  it("returns null for unknown roles", () => {
    expect(
      normalizeAgentSessionEvent({
        type: "message_start",
        // @ts-expect-error - structural double for AgentMessage
        message: { role: "mystery", timestamp: 1 },
      }),
    ).toBeNull();
  });

  it("returns null when message is not a structured object", () => {
    expect(
      normalizeAgentSessionEvent({
        type: "message_end",
        // @ts-expect-error - intentionally non-object message payload
        message: "not-a-message",
      }),
    ).toBeNull();
  });

  it("returns empty text when content is missing or non-array", () => {
    expect(
      normalizeAgentSessionEvent({
        type: "message_start",
        message: makeUserMessage(7, ""),
      }),
    ).toMatchObject({
      type: "message_start",
      role: "user",
      messageId: "user-7",
      text: "",
    });
  });

  it("message_update extracts delta from text_delta events", () => {
    const out = normalizeAgentSessionEvent({
      type: "message_update",
      message: makeAssistantMessage(100, "abc"),
      assistantMessageEvent: makeTextDeltaEvent("c"),
    });

    expect(out).toEqual({
      type: "message_update",
      messageId: "assistant-100",
      role: "assistant",
      text: "abc",
      delta: "c",
      timestamp: 100,
    });
  });

  it("message_update extracts delta from thinking_delta events", () => {
    expect(
      normalizeAgentSessionEvent({
        type: "message_update",
        message: makeAssistantMessage(200, "thinking"),
        assistantMessageEvent: makeThinkingDeltaEvent(" more"),
      }),
    ).toMatchObject({
      type: "message_update",
      delta: " more",
    });
  });

  it("message_update leaves delta undefined for unrelated assistant events", () => {
    const out = normalizeAgentSessionEvent({
      type: "message_update",
      message: makeAssistantMessage(200, "x"),
      assistantMessageEvent: makeToolCallStartEvent(),
    });

    expect(out).toMatchObject({ type: "message_update" });
    expect(out && "delta" in out ? out.delta : "missing").toBeUndefined();
  });

  it("normalizes tool_execution_start", () => {
    expect(
      normalizeAgentSessionEvent({
        type: "tool_execution_start",
        toolCallId: "tc-1",
        toolName: "read",
        args: { path: "x" },
      }),
    ).toEqual({
      type: "tool_execution_start",
      toolCallId: "tc-1",
      toolName: "read",
      args: { path: "x" },
    });
  });

  it("normalizes tool_execution_update", () => {
    expect(
      normalizeAgentSessionEvent({
        type: "tool_execution_update",
        toolCallId: "tc-2",
        toolName: "bash",
        args: { cmd: "ls" },
        partialResult: { progress: 0.5 },
      }),
    ).toEqual({
      type: "tool_execution_update",
      toolCallId: "tc-2",
      toolName: "bash",
      args: { cmd: "ls" },
      partialResult: { progress: 0.5 },
    });
  });

  it("normalizes tool_execution_end", () => {
    expect(
      normalizeAgentSessionEvent({
        type: "tool_execution_end",
        toolCallId: "tc-3",
        toolName: "bash",
        result: { stdout: "" },
        isError: false,
      }),
    ).toEqual({
      type: "tool_execution_end",
      toolCallId: "tc-3",
      toolName: "bash",
      result: { stdout: "" },
      isError: false,
    });
  });

  it("returns null for unsupported event types", () => {
    expect(
      normalizeAgentSessionEvent({
        type: "compaction_start",
        reason: "threshold",
      }),
    ).toBeNull();
  });
});

// Pi 0.84+ RPC (JSON) mode sends message_update without `message` and
// without `partial`: only the delta, its content block index and usage.
function rpcDelta(
  type: "text_delta" | "thinking_delta" | "toolcall_delta",
  delta: string,
  contentIndex = 0,
): AgentSessionEvent {
  return {
    type: "message_update",
    usage: stubUsage,
    assistantMessageEvent: { type, contentIndex, delta },
  } as unknown as AgentSessionEvent;
}

describe("createAgentSessionEventNormalizer", () => {
  it("streams delta-only message_update events into the current assistant message", () => {
    const normalize = createAgentSessionEventNormalizer();

    expect(
      normalize({ type: "message_start", message: makeAssistantMessage(10) }),
    ).toMatchObject({ type: "message_start", messageId: "assistant-10" });

    expect(normalize(rpcDelta("text_delta", "Hel"))).toEqual({
      type: "message_update",
      messageId: "assistant-10",
      role: "assistant",
      text: "Hel",
      delta: "Hel",
      timestamp: 10,
    });
    expect(normalize(rpcDelta("text_delta", "lo"))).toMatchObject({
      text: "Hello",
      delta: "lo",
    });
  });

  it("joins text by content block and leaves thinking out of the text", () => {
    const normalize = createAgentSessionEventNormalizer();
    normalize({ type: "message_start", message: makeAssistantMessage(1) });

    expect(normalize(rpcDelta("thinking_delta", "hmm", 0))).toMatchObject({
      text: "",
      delta: "hmm",
    });
    normalize(rpcDelta("text_delta", "first", 1));
    normalize(rpcDelta("text_delta", " second", 3));

    expect(normalize(rpcDelta("text_delta", "!", 1))).toMatchObject({
      text: "first! second",
    });
  });

  it("ignores delta-only updates with no assistant message in progress", () => {
    const normalize = createAgentSessionEventNormalizer();

    expect(normalize(rpcDelta("text_delta", "orphan"))).toBeNull();

    normalize({ type: "message_start", message: makeAssistantMessage(1) });
    normalize({
      type: "message_end",
      message: makeAssistantMessage(1, "done"),
    });

    expect(normalize(rpcDelta("text_delta", "late"))).toBeNull();
  });

  it("ignores delta-only updates that carry no text", () => {
    const normalize = createAgentSessionEventNormalizer();
    normalize({ type: "message_start", message: makeAssistantMessage(1) });

    expect(normalize(rpcDelta("toolcall_delta", '{"a":'))).toBeNull();
  });

  it("does not let a user message interrupt the streaming assistant message", () => {
    const normalize = createAgentSessionEventNormalizer();
    normalize({ type: "message_start", message: makeAssistantMessage(1) });
    normalize({ type: "message_start", message: makeUserMessage(2, "steer") });

    expect(normalize(rpcDelta("text_delta", "x"))).toMatchObject({
      messageId: "assistant-1",
    });
  });

  it("still accepts message_update events that include the full message", () => {
    const normalize = createAgentSessionEventNormalizer();

    expect(
      normalize({
        type: "message_update",
        message: makeAssistantMessage(5, "full text"),
        assistantMessageEvent: makeTextDeltaEvent("text"),
      }),
    ).toMatchObject({ messageId: "assistant-5", text: "full text" });
  });

  it("drops Pi system messages", () => {
    const normalize = createAgentSessionEventNormalizer();
    const systemMessage = {
      role: "system",
      content: "",
      timestamp: 3,
    } as unknown as ReturnType<typeof makeAssistantMessage>;

    expect(
      normalize({ type: "message_start", message: systemMessage }),
    ).toBeNull();
    expect(
      normalize({ type: "message_end", message: systemMessage }),
    ).toBeNull();
  });

  it("holds agent_end back while Pi retries, then ends on the final agent_end", () => {
    const normalize = createAgentSessionEventNormalizer();

    expect(
      normalize({ type: "agent_end", messages: [], willRetry: true }),
    ).toBeNull();
    expect(normalize({ type: "agent_start" })).toEqual({
      type: "agent_start",
    });
    expect(
      normalize({ type: "agent_end", messages: [], willRetry: false }),
    ).toEqual({ type: "agent_end" });
    expect(normalize({ type: "agent_settled", aborted: false })).toBeNull();
  });

  it("ends the run on agent_settled when a pending retry is cancelled", () => {
    const normalize = createAgentSessionEventNormalizer();

    normalize({ type: "agent_end", messages: [], willRetry: true });

    expect(normalize({ type: "agent_settled", aborted: true })).toEqual({
      type: "agent_end",
    });
  });

  it("treats agent_end without willRetry (Pi 0.79) as the end of the run", () => {
    const normalize = createAgentSessionEventNormalizer();

    expect(
      normalize({
        type: "agent_end",
        messages: [],
      } as unknown as AgentSessionEvent),
    ).toEqual({ type: "agent_end" });
  });
});
