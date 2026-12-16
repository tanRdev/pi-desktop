import { globalShortcutRegistry } from "@/lib/keyboard";
import { getCommandContext } from "./command-context";
import type { Command } from "./command-registry";
import { registerCommand } from "./command-registry";
import { installContextCommands } from "./context-commands";
import { installDevCommands } from "./dev-commands";
import { installGitCommands } from "./git-commands";
import { installWorkspaceCommands } from "./workspace-commands";

/**
 * Default commands fire lightweight custom events on `window`, so other parts
 * of the app can opt in without the palette needing to know about stores.
 *
 * Event names are stable: `pi:command:<id>`.
 *
 * Every command here must have a listener, or do its work itself: a command
 * that appears in the palette but does nothing is worse than a missing one.
 */
function dispatchCommandEvent(id: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(`pi:command:${id}`));
}

function focusPrompt(): void {
  if (typeof document === "undefined") return;
  document.querySelector<HTMLElement>("[data-testid='chat-input']")?.focus();
}

export const DEFAULT_COMMANDS: ReadonlyArray<Command> = [
  {
    id: "new-thread",
    title: "New Thread",
    group: "Thread",
    shortcut: "⌘N",
    keywords: ["thread", "conversation", "chat", "create"],
    when: () => getCommandContext().hasWorktree,
    run: () => {
      dispatchCommandEvent("new-thread");
    },
  },
  {
    id: "focus-prompt",
    title: "Focus Prompt",
    group: "Thread",
    shortcut: "⌘L",
    keywords: ["focus", "prompt", "input", "compose"],
    when: () => getCommandContext().hasActiveThread,
    run: focusPrompt,
  },
  {
    id: "open-settings",
    title: "Open Settings",
    group: "Preferences",
    shortcut: "⌘,",
    keywords: ["preferences", "config", "settings"],
    run: () => {
      dispatchCommandEvent("open-settings");
    },
  },
  {
    id: "show-shortcuts",
    title: "Keyboard Shortcuts",
    group: "Preferences",
    shortcut: "?",
    keywords: ["keyboard", "shortcuts", "keys", "help"],
    run: () => {
      window.dispatchEvent(new CustomEvent("pi:shortcut-help:open"));
    },
  },
];

/**
 * Map of command id → keyboard registry combo. Only commands that should be
 * globally bound and discoverable in the help overlay are listed here.
 *
 * NOTE: `open-settings` is intentionally omitted — `SettingsHost` owns the
 * `Mod+,` binding via `settings.open` to avoid a duplicate registration.
 */
const COMMAND_KEYBOARD_BINDINGS: ReadonlyArray<{
  id: string;
  keys: string | string[];
  description: string;
  group: string;
  run: () => void;
}> = [
  {
    id: "toggle-sidebar",
    keys: "Mod+B",
    description: "Toggle sidebar",
    group: "View",
    run: () => dispatchCommandEvent("toggle-sidebar"),
  },
  {
    id: "new-thread",
    keys: "Mod+N",
    description: "New thread",
    group: "File",
    run: () => dispatchCommandEvent("new-thread"),
  },
  {
    id: "focus-prompt",
    keys: "Mod+L",
    description: "Focus prompt",
    group: "View",
    run: focusPrompt,
  },
];

let registered = false;
let disposers: Array<() => void> = [];

/**
 * Install the default command set. Idempotent — safe to call many times.
 * Returns a teardown function that unregisters everything installed here.
 *
 * Install order is display order: everyday commands first, developer tools
 * last.
 */
export function installDefaultCommands(): () => void {
  if (registered) {
    return () => undefined;
  }
  registered = true;

  const [threadCommands, preferenceCommands] = [
    DEFAULT_COMMANDS.filter((c) => c.group !== "Preferences"),
    DEFAULT_COMMANDS.filter((c) => c.group === "Preferences"),
  ];

  disposers = threadCommands.map((c) => registerCommand(c));
  // Namespaced command groups. Each install fn is idempotent and returns
  // its own teardown which we collect so `installDefaultCommands` cleans
  // them up too.
  disposers.push(installWorkspaceCommands());
  disposers.push(installContextCommands());
  disposers.push(installGitCommands());
  disposers.push(...preferenceCommands.map((c) => registerCommand(c)));
  disposers.push(installDevCommands());

  for (const binding of COMMAND_KEYBOARD_BINDINGS) {
    disposers.push(
      globalShortcutRegistry.register({
        id: `command.${binding.id}`,
        keys: binding.keys,
        description: binding.description,
        group: binding.group,
        run: binding.run,
      }),
    );
  }

  return () => {
    for (const dispose of disposers) dispose();
    disposers = [];
    registered = false;
  };
}
