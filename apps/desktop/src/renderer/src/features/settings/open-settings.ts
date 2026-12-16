/** Opens the Settings dialog from anywhere, optionally at one section. */
export function openSettings(section?: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("pi:command", {
      detail: {
        commandId: "open-settings",
        ...(section ? { section } : {}),
      },
    }),
  );
}
