// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type CommandContext,
  resetCommandContext,
  setCommandContext,
} from "./command-context";
import { commandRegistry } from "./command-registry";
import {
  CLOSE_FILE_EVENT,
  CONTEXT_COMMANDS,
  installContextCommands,
} from "./context-commands";

const RUN_CONTEXT = {
  modifier: false,
  close: () => undefined,
  keepOpen: () => undefined,
};

function publish(overrides: Partial<CommandContext>) {
  setCommandContext({
    hasRepository: true,
    hasWorktree: true,
    hasActiveThread: true,
    openFileId: null,
    workspacePath: null,
    ...overrides,
  });
}

function visibleIds(): string[] {
  return commandRegistry.search("").map((hit) => hit.command.id);
}

afterEach(() => {
  commandRegistry.clear();
  resetCommandContext();
  Reflect.deleteProperty(window, "piDesktop");
});

describe("context-commands", () => {
  it("installs once and removes everything on teardown", () => {
    const first = installContextCommands();
    const second = installContextCommands();
    expect(commandRegistry.list()).toHaveLength(CONTEXT_COMMANDS.length);
    second();
    expect(commandRegistry.list()).toHaveLength(CONTEXT_COMMANDS.length);
    first();
    expect(commandRegistry.list()).toHaveLength(0);
  });

  it("hides commands whose target is not open", () => {
    const dispose = installContextCommands();
    expect(visibleIds()).toEqual([]);

    publish({ openFileId: "file-1" });
    expect(visibleIds()).toEqual(["editor-close-file"]);

    publish({ workspacePath: "/tmp/repo" });
    expect(visibleIds()).toEqual(["copy-path"]);
    dispose();
  });

  it("closes the file that is open", () => {
    const listener = vi.fn();
    window.addEventListener(CLOSE_FILE_EVENT, listener);
    const dispose = installContextCommands();
    publish({ openFileId: "file-1" });

    commandRegistry.run("editor-close-file", RUN_CONTEXT);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener.mock.calls[0]?.[0].detail).toEqual({ windowId: "file-1" });
    dispose();
    window.removeEventListener(CLOSE_FILE_EVENT, listener);
  });

  it("copies the worktree path, not the app's own page path", () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(window, "piDesktop", {
      value: { clipboard: { writeText } },
      configurable: true,
    });
    const dispose = installContextCommands();
    publish({ workspacePath: "/tmp/repo" });

    commandRegistry.run("copy-path", RUN_CONTEXT);

    expect(writeText).toHaveBeenCalledWith("/tmp/repo");
    dispose();
  });
});
