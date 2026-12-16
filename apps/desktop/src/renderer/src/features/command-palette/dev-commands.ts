import { toast } from "@/lib/toast";
import type { Command } from "./command-registry";
import { registerCommand } from "./command-registry";

const GROUP = "Developer";

async function copy(text: string, label: string): Promise<void> {
  try {
    await window.piDesktop.clipboard.writeText(text);
    toast.success(`${label} copied`);
  } catch {
    toast.error(`Could not copy ${label.toLowerCase()}`);
  }
}

async function copyAppVersion(): Promise<void> {
  const { appVersion } = await window.piDesktop.shell.getSnapshot();
  await copy(appVersion, "App version");
}

export const DEV_COMMANDS: ReadonlyArray<Command> = [
  {
    id: "reload-window",
    title: "Reload Window",
    group: GROUP,
    shortcut: "⌘R",
    keywords: ["refresh", "reload", "renderer"],
    run: () => {
      window.location.reload();
    },
  },
  {
    id: "copy-app-version",
    title: "Copy App Version",
    group: GROUP,
    keywords: ["copy", "version", "about"],
    run: () => {
      void copyAppVersion();
    },
  },
  {
    id: "copy-user-agent",
    title: "Copy User Agent",
    group: GROUP,
    keywords: ["copy", "user", "agent", "ua", "browser"],
    run: () => {
      void copy(navigator.userAgent, "User agent");
    },
  },
  {
    id: "trigger-crash",
    title: "Trigger Crash",
    subtitle: "Throws to verify the error boundary",
    group: GROUP,
    keywords: ["crash", "error", "boundary", "debug", "throw"],
    // Only useful while working on the app itself.
    when: () => import.meta.env.DEV,
    run: () => {
      throw new Error(
        "[dev-commands] Synthetic crash from command palette: trigger-crash",
      );
    },
  },
];

let registered = false;
let disposers: Array<() => void> = [];

/**
 * Install the developer command set. Idempotent — safe to call many times.
 * Returns a teardown function.
 */
export function installDevCommands(): () => void {
  if (registered) {
    return () => undefined;
  }
  registered = true;
  disposers = DEV_COMMANDS.map((c) => registerCommand(c));
  return () => {
    for (const dispose of disposers) dispose();
    disposers = [];
    registered = false;
  };
}
