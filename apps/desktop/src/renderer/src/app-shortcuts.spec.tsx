// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppShortcuts } from "./app-shortcuts";
import { globalShortcutRegistry } from "./lib/keyboard";

describe("AppShortcuts", () => {
  beforeEach(() => {
    globalShortcutRegistry.clear();
  });

  afterEach(() => {
    cleanup();
    globalShortcutRegistry.clear();
  });

  it("registers the app-wide shortcuts", () => {
    render(<AppShortcuts />);

    expect(globalShortcutRegistry.list().map((entry) => entry.id)).toEqual([
      "command-palette.open.alias",
      "app.reload-window",
    ]);
  });

  it.each([
    { key: "z", metaKey: true },
    { key: "z", ctrlKey: true },
    { key: "z", metaKey: true, shiftKey: true },
    { key: "y", ctrlKey: true },
  ])("leaves undo and redo to the text field: %o", (init) => {
    render(<AppShortcuts />);
    const event = new KeyboardEvent("keydown", { ...init, cancelable: true });

    globalShortcutRegistry.handleEvent(event);

    expect(event.defaultPrevented).toBe(false);
  });
});
