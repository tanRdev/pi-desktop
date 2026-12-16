import { toast } from "@/lib/toast";
import { getCommandContext } from "./command-context";
import type { Command } from "./command-registry";
import { registerCommand } from "./command-registry";

/** Sent with `{ windowId }` when the user closes the open file. */
export const CLOSE_FILE_EVENT = "pi:context:close-file";

async function copyWorkspacePath(): Promise<void> {
  const { workspacePath } = getCommandContext();
  if (!workspacePath) return;
  try {
    await window.piDesktop.clipboard.writeText(workspacePath);
    toast.success("Path copied");
  } catch {
    toast.error("Failed to copy path");
  }
}

/** Commands that need a file or worktree to be open. */
export const CONTEXT_COMMANDS: ReadonlyArray<Command> = [
  {
    id: "editor-close-file",
    title: "Close File",
    group: "File",
    keywords: ["close", "file", "editor"],
    when: () => getCommandContext().openFileId !== null,
    run: () => {
      const { openFileId } = getCommandContext();
      if (!openFileId) return;
      window.dispatchEvent(
        new CustomEvent(CLOSE_FILE_EVENT, {
          detail: { windowId: openFileId },
        }),
      );
    },
  },
  {
    id: "copy-path",
    title: "Copy Worktree Path",
    group: "File",
    keywords: ["copy", "path", "clipboard", "location", "folder"],
    when: () => getCommandContext().workspacePath !== null,
    run: () => {
      void copyWorkspacePath();
    },
  },
];

let registered = false;
let disposers: Array<() => void> = [];

export function installContextCommands(): () => void {
  if (registered) {
    return () => undefined;
  }
  registered = true;
  disposers = CONTEXT_COMMANDS.map((c) => registerCommand(c));
  return () => {
    for (const dispose of disposers) dispose();
    disposers = [];
    registered = false;
  };
}
