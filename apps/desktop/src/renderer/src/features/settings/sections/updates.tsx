import { useCallback, useEffect, useState } from "react";
import { useUpdater } from "@/hooks/use-updater";
import { SettingsRow, SettingsSection, SettingsToggle } from "../controls";

export function UpdatesSection() {
  const { state } = useUpdater();
  const [autoDownload, setAutoDownload] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void window.piDesktop.state
      .getAppPreferences()
      .then((prefs) => {
        if (!cancelled) {
          setAutoDownload(prefs.autoDownloadUpdates === true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAutoDownload(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleToggle = useCallback(async (next: boolean) => {
    setAutoDownload(next);
    setIsBusy(true);
    try {
      await window.piDesktop.state.updateAppPreferences({
        autoDownloadUpdates: next,
      });
    } catch {
      setAutoDownload((current) => !current);
    } finally {
      setIsBusy(false);
    }
  }, []);

  if (state.unavailable) {
    return (
      <SettingsSection
        title="Updates"
        description="This build uses manual updates. Install the latest DMG from Pi Desktop releases."
      >
        <SettingsRow
          label="In-app updates"
          description="Available in builds signed with an Apple Developer ID."
        >
          <span>Unavailable</span>
        </SettingsRow>
      </SettingsSection>
    );
  }

  return (
    <SettingsSection
      title="Updates"
      description="Control how Pi Desktop downloads app updates."
    >
      <SettingsRow
        label="Auto-download updates"
        description="When an update is available, download it in the background. Updates install when you quit. You can also restart to install them sooner."
        htmlFor="settings-auto-download-updates"
      >
        <SettingsToggle
          id="settings-auto-download-updates"
          checked={autoDownload}
          onChange={(next) => {
            void handleToggle(next);
          }}
          label="Auto-download updates"
          disabled={isBusy}
        />
      </SettingsRow>
    </SettingsSection>
  );
}
