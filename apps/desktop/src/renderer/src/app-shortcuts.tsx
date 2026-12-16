import { useKeyboardShortcut } from "@/lib/keyboard";

/**
 * App-wide keyboard shortcuts that don't belong to a specific host.
 * Mounted once near the app root. Renders nothing.
 */
export function AppShortcuts(): null {
  useKeyboardShortcut(
    {
      id: "command-palette.open.alias",
      keys: "Mod+Shift+P",
      description: "Open command palette",
      group: "General",
      allowInInput: true,
    },
    () => {
      window.dispatchEvent(new CustomEvent("pi:command-palette:toggle"));
    },
  );

  useKeyboardShortcut(
    {
      id: "app.reload-window",
      keys: "Mod+Shift+R",
      description: "Reload window",
      group: "View",
    },
    () => {
      window.location.reload();
    },
  );

  return null;
}
