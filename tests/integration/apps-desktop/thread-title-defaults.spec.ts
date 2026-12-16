import { describe, expect, it } from "vitest";
import {
  createThreadTitle,
  DEFAULT_UNTITLED_THREAD_TITLE,
  FALLBACK_THREAD_TITLES,
  generateThreadTitleFromMessage,
  getDefaultThreadTitle,
  upgradeLegacyThreadTitle,
} from "../../../apps/desktop/src/thread-title-defaults";

describe("thread title defaults", () => {
  it("uses a descriptive default title for new threads", () => {
    expect(DEFAULT_UNTITLED_THREAD_TITLE).toBe("New thread");
    expect(FALLBACK_THREAD_TITLES.length).toBeGreaterThan(64);
    expect(new Set(FALLBACK_THREAD_TITLES).size).toBe(
      FALLBACK_THREAD_TITLES.length,
    );

    for (const title of FALLBACK_THREAD_TITLES) {
      expect(title).toMatch(/^[A-Z][a-z]+$/);
      expect(title.toLowerCase()).not.toContain("thread");
      expect(title).not.toMatch(/\s/);
    }

    expect(getDefaultThreadTitle()).toBe("New thread");
    expect(createThreadTitle(() => 0)).toBe(FALLBACK_THREAD_TITLES[0]);
    expect(createThreadTitle(() => 0.999999)).toBe(
      FALLBACK_THREAD_TITLES[FALLBACK_THREAD_TITLES.length - 1],
    );
  });

  it("upgrades the old placeholder title and keeps real titles", () => {
    expect(upgradeLegacyThreadTitle("Pi")).toBe("New thread");
    expect(upgradeLegacyThreadTitle("Pi upgrade notes")).toBe(
      "Pi upgrade notes",
    );
  });

  it("skips already-used names when generating titles", () => {
    const usedTitles = new Set([
      FALLBACK_THREAD_TITLES[0],
      FALLBACK_THREAD_TITLES[1],
    ]);

    expect(createThreadTitle(() => 0, usedTitles)).toBe(
      FALLBACK_THREAD_TITLES[2],
    );
  });

  describe("generateThreadTitleFromMessage", () => {
    it("generates title from message text", () => {
      expect(generateThreadTitleFromMessage("Hello world")).toBe("Hello world");
      expect(generateThreadTitleFromMessage("Fix the login bug")).toBe(
        "Fix the login bug",
      );
    });

    it("cuts long messages at a word boundary with an ellipsis", () => {
      expect(
        generateThreadTitleFromMessage(
          "Add a subtract function and explain the change in the README file",
        ),
      ).toBe("Add a subtract function and explain the change…");
    });

    it("cuts a single very long word", () => {
      const title = generateThreadTitleFromMessage("x".repeat(200));
      expect(title).toHaveLength(48);
      expect(title.endsWith("…")).toBe(true);
    });

    it("uses only the first line", () => {
      expect(
        generateThreadTitleFromMessage("Fix this error\n\nTypeError: x"),
      ).toBe("Fix this error");
    });

    it("returns default title for empty message", () => {
      expect(generateThreadTitleFromMessage("")).toBe("New thread");
      expect(generateThreadTitleFromMessage("   ")).toBe("New thread");
    });

    it("capitalizes first letter", () => {
      expect(generateThreadTitleFromMessage("hello world")).toBe("Hello world");
    });

    it("handles single word messages", () => {
      expect(generateThreadTitleFromMessage("Refactor")).toBe("Refactor");
    });
  });
});
