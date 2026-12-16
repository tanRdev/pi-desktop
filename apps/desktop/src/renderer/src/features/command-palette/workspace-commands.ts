import { zoomManager } from "@/lib/zoom";
import type { Command } from "./command-registry";
import { registerCommand } from "./command-registry";

function dispatchCommandEvent(id: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("pi:command", { detail: { commandId: id } }),
  );
}

export const WORKSPACE_COMMANDS: ReadonlyArray<Command> = [
  {
    id: "workspace-open-folder",
    title: "Add Repository…",
    group: "File",
    keywords: ["open", "folder", "directory", "project", "workspace", "add"],
    run: () => {
      dispatchCommandEvent("open-folder");
    },
  },
  {
    id: "toggle-sidebar",
    title: "Toggle Sidebar",
    group: "View",
    shortcut: "⌘B",
    keywords: ["sidebar", "panel", "navigation", "toggle"],
    run: () => {
      dispatchCommandEvent("toggle-sidebar");
    },
  },
  {
    id: "workspace-zoom-in",
    title: "Zoom In",
    group: "View",
    shortcut: "⌘+",
    keywords: ["zoom", "in", "scale", "magnify"],
    run: () => {
      zoomManager.zoomIn();
    },
  },
  {
    id: "workspace-zoom-out",
    title: "Zoom Out",
    group: "View",
    shortcut: "⌘-",
    keywords: ["zoom", "out", "scale", "shrink"],
    run: () => {
      zoomManager.zoomOut();
    },
  },
  {
    id: "workspace-reset-zoom",
    title: "Reset Zoom",
    group: "View",
    shortcut: "⌘0",
    keywords: ["zoom", "reset", "default", "scale"],
    run: () => {
      zoomManager.resetZoom();
    },
  },
];

let registered = false;
let disposers: Array<() => void> = [];

export function installWorkspaceCommands(): () => void {
  if (registered) {
    return () => undefined;
  }
  registered = true;
  disposers = WORKSPACE_COMMANDS.map((c) => registerCommand(c));
  return () => {
    for (const dispose of disposers) dispose();
    disposers = [];
    registered = false;
  };
}
