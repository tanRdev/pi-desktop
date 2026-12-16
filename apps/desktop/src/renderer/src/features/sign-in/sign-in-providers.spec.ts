import { describe, expect, it } from "vitest";
import {
  getSignInName,
  getSignInPlan,
  sortSignInProviders,
} from "./sign-in-providers";

describe("sign-in providers", () => {
  it("puts signed-in accounts first, then well-known ones", () => {
    const sorted = sortSignInProviders([
      { id: "radius", name: "Radius" },
      { id: "github-copilot", name: "GitHub Copilot" },
      { id: "xai", name: "xAI", isAuthenticated: true },
      { id: "anthropic", name: "Anthropic (Claude Pro/Max)" },
    ]);

    expect(sorted.map((provider) => provider.id)).toEqual([
      "xai",
      "anthropic",
      "github-copilot",
      "radius",
    ]);
  });

  it("uses the names people know", () => {
    expect(getSignInName("anthropic")).toBe("Claude");
    expect(getSignInName("xai")).toBe("xAI");
    expect(getSignInPlan({ id: "openai-codex", name: "OpenAI" })).toBe(
      "ChatGPT Plus or Pro",
    );
    expect(getSignInPlan({ id: "radius", name: "Radius" })).toBe("Radius");
  });
});
