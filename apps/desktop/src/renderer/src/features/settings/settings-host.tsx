import { useCallback, useEffect, useState } from "react";
import { globalShortcutRegistry } from "@/lib/keyboard";
import {
  DEFAULT_SECTION,
  isSectionId,
  type SectionId,
  SettingsDialog,
} from "./settings-dialog";
import { SettingsEffects } from "./settings-effects";

type PiCommandEventDetail = {
  commandId?: string;
  section?: string;
};

/**
 * Mount-once host that owns the open/closed state and the Cmd+, / Ctrl+,
 * hotkey. Drop `<SettingsHost />` anywhere near the app root.
 */
export function SettingsHost() {
  const [open, setOpen] = useState(false);
  const [section, setSection] = useState<SectionId>(DEFAULT_SECTION);

  const handleOpenChange = useCallback((next: boolean) => {
    setOpen(next);
  }, []);

  const openSettings = useCallback(() => {
    setOpen(true);
  }, []);

  useEffect(() => {
    const unregister = globalShortcutRegistry.register({
      id: "settings.open",
      keys: "Mod+,",
      description: "Open settings",
      group: "General",
      allowInInput: true,
      run: openSettings,
    });
    return unregister;
  }, [openSettings]);

  useEffect(() => {
    const handleSharedCommand = (event: Event) => {
      if (!(event instanceof CustomEvent)) return;
      const detail = event.detail as PiCommandEventDetail | undefined;
      if (
        detail?.commandId === "open-settings" ||
        detail?.commandId === "settings"
      ) {
        if (isSectionId(detail.section)) {
          setSection(detail.section);
        }
        openSettings();
      }
    };

    window.addEventListener("pi:command", handleSharedCommand);
    window.addEventListener("pi:command:open-settings", openSettings);

    return () => {
      window.removeEventListener("pi:command", handleSharedCommand);
      window.removeEventListener("pi:command:open-settings", openSettings);
    };
  }, [openSettings]);

  return (
    <>
      <SettingsEffects />
      <SettingsDialog
        open={open}
        onOpenChange={handleOpenChange}
        activeSection={section}
        onSectionChange={setSection}
      />
    </>
  );
}
