import { describe, expect, it } from "vitest";
import { getLastReplyError, getReplyError } from "./pi-reply-error.js";

const FAILED = {
  role: "assistant",
  timestamp: 2,
  content: [],
  stopReason: "error",
  errorMessage: "403 key blocked",
};

describe("getReplyError", () => {
  it("reads the reason from a failed reply", () => {
    expect(getReplyError(FAILED)).toBe("403 key blocked");
    expect(getReplyError({ ...FAILED, errorMessage: undefined })).toBe(
      "The model did not reply.",
    );
  });

  it("ignores finished, stopped and user messages", () => {
    expect(getReplyError({ ...FAILED, stopReason: "stop" })).toBeNull();
    expect(getReplyError({ ...FAILED, stopReason: "aborted" })).toBeNull();
    expect(getReplyError({ ...FAILED, role: "user" })).toBeNull();
    expect(getReplyError(undefined)).toBeNull();
  });

  it("only reports the latest message", () => {
    expect(getLastReplyError([FAILED])).toBe("403 key blocked");
    expect(getLastReplyError([FAILED, { role: "user" }])).toBeNull();
    expect(getLastReplyError([])).toBeNull();
  });
});
