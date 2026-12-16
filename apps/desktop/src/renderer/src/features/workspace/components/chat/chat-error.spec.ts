import { describe, expect, it } from "vitest";

import { describeChatError, getChatErrorDetail } from "./chat-error";

describe("describeChatError", () => {
  it("classifies auth failures without using the raw string as the title", () => {
    const result = describeChatError(
      "OAuth login failed: Unauthorized 401 for anthropic",
    );
    expect(result.kind).toBe("auth");
    expect(result.title).toBe("Sign-in required");
    expect(result.title.toLowerCase()).not.toContain("unauthorized");
    expect(result.guidance.toLowerCase()).toMatch(/connect|authenticat|retry/);
  });

  it("classifies token and model failures with next steps", () => {
    expect(describeChatError("token limit exceeded").kind).toBe("token");
    expect(describeChatError("model foo is unavailable").kind).toBe("model");
    expect(describeChatError("boom").kind).toBe("generic");
  });

  it("classifies missing Pi CLI as a runtime error, not model unavailable", () => {
    const result = describeChatError(
      "Could not find the 'pi' CLI.\nMake sure 'pi' is installed.",
    );
    expect(result.kind).toBe("runtime");
    expect(result.title).toBe("Pi CLI not found");
    expect(result.guidance.toLowerCase()).toMatch(/install|pi_cli_path/);
  });
});

describe("getChatErrorDetail", () => {
  it("unwraps the provider's sentence from nested JSON", () => {
    const inner = JSON.stringify({
      error: { code: 403, message: "Your API key is blocked." },
    });
    const outer = JSON.stringify({ error: { message: inner, code: 403 } });

    expect(getChatErrorDetail(outer)).toBe("Your API key is blocked.");
    expect(getChatErrorDetail(`403 ${inner}`)).toBe("Your API key is blocked.");
  });

  it("keeps plain text and shortens very long errors", () => {
    expect(getChatErrorDetail("fetch failed")).toBe("fetch failed");
    expect(getChatErrorDetail("x".repeat(900))).toHaveLength(301);
  });
});
