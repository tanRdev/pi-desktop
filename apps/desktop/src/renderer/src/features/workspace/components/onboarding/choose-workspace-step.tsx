import { Button, cn } from "@pi-desktop/ui";
import * as React from "react";
import {
  FolderOpen,
  ICON_SIZE_MD,
  ICON_SIZE_XL,
} from "@/components/ui/phosphor-icons";

function normalizeSelectedPaths(selection: unknown): string[] {
  if (typeof selection === "string") {
    return selection ? [selection] : [];
  }

  if (!Array.isArray(selection)) {
    return [];
  }

  return selection.filter(
    (entry): entry is string => typeof entry === "string" && entry.length > 0,
  );
}

export function ChooseWorkspaceStep({
  onWorkspaceSelected,
}: {
  onWorkspaceSelected: () => void;
}) {
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleOpen = React.useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      let selectedPaths: string[] = [];

      if (
        typeof window !== "undefined" &&
        window.piDesktop?.dialog &&
        typeof (window.piDesktop.dialog as Record<string, unknown>)
          .openDirectory === "function"
      ) {
        const openDirectoryFn = (
          window.piDesktop.dialog as Record<string, unknown> & {
            openDirectory?: () => Promise<unknown>;
          }
        ).openDirectory;
        selectedPaths = normalizeSelectedPaths(await openDirectoryFn?.());
      } else if (typeof window !== "undefined" && window.piDesktop?.dialog) {
        selectedPaths = normalizeSelectedPaths(
          await window.piDesktop.dialog.showOpenDialog({
            properties: ["openDirectory"],
            title: "Choose your first workspace",
          }),
        );
      }

      const selectedPath = selectedPaths[0];
      if (!selectedPath) {
        return;
      }

      await window.piDesktop.repositories.add(selectedPath);
      onWorkspaceSelected();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "That folder could not be added. Pick a Git repository.",
      );
    } finally {
      setBusy(false);
    }
  }, [onWorkspaceSelected]);

  return (
    <div className="flex flex-col items-center gap-5 px-6 py-8">
      <FolderOpen className={cn(ICON_SIZE_XL, "text-white/70")} />
      <div className="flex flex-col items-center gap-2 text-center">
        <h2 className="text-lg font-semibold text-white">
          Choose your first workspace
        </h2>
        <p className="max-w-[320px] text-base leading-relaxed text-white/65">
          Open a folder to start working. Pi Desktop will watch your project and
          provide AI assistance as you code.
        </p>
      </div>
      <Button
        type="button"
        variant="secondary"
        size="default"
        disabled={busy}
        onClick={handleOpen}
        data-testid="onboarding-open-folder"
      >
        <FolderOpen className={ICON_SIZE_MD} />
        Open Folder
      </Button>
      {error ? (
        <p
          role="alert"
          className="max-w-[320px] text-center text-sm text-red-300"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
