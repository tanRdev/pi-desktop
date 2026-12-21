// @vitest-environment jsdom

import type { PiDiscoveryResult, ShellAgentMode } from "@pi-desktop/shared";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/lib/theme";
import {
  installMockPiDesktop,
  uninstallMockPiDesktop,
} from "../../../../test/mock-pi-desktop";
import { type SectionId, SettingsDialog } from "./settings-dialog";
import {
  __resetUiSettingsStoreForTests,
  DEFAULT_UI_SETTINGS,
  UI_SETTINGS_STORAGE_KEY,
} from "./use-settings";

function createMediaQuery(initiallyDark: boolean) {
  const listeners = new Set<(e: MediaQueryListEvent) => void>();
  return {
    matches: initiallyDark,
    addEventListener: vi.fn(
      (type: string, handler: (e: MediaQueryListEvent) => void) => {
        if (type === "change") listeners.add(handler);
      },
    ),
    removeEventListener: vi.fn(),
  };
}

beforeEach(() => {
  window.localStorage.clear();
  __resetUiSettingsStoreForTests();
  const mql = createMediaQuery(true);
  vi.spyOn(window, "matchMedia").mockImplementation((query: string) =>
    query === "(prefers-color-scheme: dark)"
      ? (mql as unknown as MediaQueryList)
      : ({
          matches: false,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        } as unknown as MediaQueryList),
  );
});

afterEach(() => {
  cleanup();
  uninstallMockPiDesktop();
  window.localStorage.clear();
  __resetUiSettingsStoreForTests();
  vi.restoreAllMocks();
});

function Harness({ initialSection }: { initialSection: SectionId }) {
  const [section, setSection] = useState<SectionId>(initialSection);
  return (
    <ThemeProvider>
      <SettingsDialog
        open
        onOpenChange={() => {}}
        activeSection={section}
        onSectionChange={setSection}
      />
    </ThemeProvider>
  );
}

function renderDialog(initialSection: SectionId = "appearance") {
  return render(<Harness initialSection={initialSection} />);
}

function mockPi(
  discovery: Partial<PiDiscoveryResult>,
  agentMode: ShellAgentMode = "cli",
) {
  installMockPiDesktop({
    shell: {
      getSnapshot: vi.fn(async () => ({ runtime: { agentMode } })),
    },
    agent: {
      getDiscovery: vi.fn(async () => ({
        isInstalled: true,
        skills: [],
        commands: [],
        ...discovery,
      })),
      getOAuthProviders: vi.fn(async () => [
        { id: "anthropic", name: "Anthropic", isAuthenticated: true },
        { id: "github", name: "GitHub Copilot", isAuthenticated: false },
      ]),
    },
  } as unknown as Parameters<typeof installMockPiDesktop>[0]);
}

describe("SettingsDialog", () => {
  it("renders the section it is given", () => {
    renderDialog();

    const panel = screen.getByTestId("settings-panel");
    expect(panel).toHaveAttribute("data-active-section", "appearance");
    expect(screen.getByLabelText("Font size")).toBeInTheDocument();
  });

  it("switches sections when a tab is selected", async () => {
    const user = userEvent.setup();
    renderDialog();

    await user.click(screen.getByTestId("settings-tab-terminal"));

    const panel = screen.getByTestId("settings-panel");
    expect(panel).toHaveAttribute("data-active-section", "terminal");
    expect(screen.getByLabelText("Scrollback")).toBeInTheDocument();
    expect(screen.getByLabelText("Cursor style")).toBeInTheDocument();
  });

  it("shows editor controls on the editor tab", async () => {
    const user = userEvent.setup();
    renderDialog();

    await user.click(screen.getByTestId("settings-tab-editor"));

    expect(screen.getByLabelText("Tab size")).toBeInTheDocument();
    expect(
      screen.getByRole("switch", { name: "Word wrap" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("switch", { name: "Line numbers" }),
    ).toBeInTheDocument();
  });

  it("persists toggle changes through localStorage", async () => {
    const user = userEvent.setup();
    renderDialog();

    const toggle = screen.getByRole("switch", { name: "Reduce motion" });
    expect(toggle).toHaveAttribute("aria-checked", "false");

    await user.click(toggle);

    expect(toggle).toHaveAttribute("aria-checked", "true");
    const raw = window.localStorage.getItem(UI_SETTINGS_STORAGE_KEY);
    expect(raw).not.toBeNull();
    if (raw !== null) {
      expect(JSON.parse(raw).reducedMotion).toBe(true);
    }
  });

  it("persists numeric changes through localStorage", () => {
    renderDialog();

    const input = screen.getByLabelText("Font size");
    fireEvent.change(input, { target: { value: "18" } });

    const raw = window.localStorage.getItem(UI_SETTINGS_STORAGE_KEY);
    expect(raw).not.toBeNull();
    if (raw !== null) {
      expect(JSON.parse(raw).fontSize).toBe(18);
    }
  });

  it("exposes updates auto-download and keeps the danger zone section", async () => {
    const user = userEvent.setup();
    installMockPiDesktop({
      state: {
        getAppPreferences: vi.fn(async () => ({
          autoDownloadUpdates: false,
        })),
        updateAppPreferences: vi.fn(async (updates) => updates),
      },
    });
    renderDialog();

    expect(screen.getByTestId("settings-tab-shortcuts")).toBeInTheDocument();
    expect(screen.getByTestId("settings-tab-agent")).toBeInTheDocument();
    expect(
      screen.getByTestId("settings-tab-notifications"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("settings-tab-updates")).toBeInTheDocument();
    await user.click(screen.getByTestId("settings-tab-updates"));
    expect(screen.getByText(/Auto-download updates/i)).toBeInTheDocument();

    await user.click(screen.getByTestId("settings-tab-danger-zone"));
    expect(
      screen.getByRole("button", { name: /Clear cache/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Reset preferences/i }),
    ).toBeInTheDocument();
  });

  it("shows notification controls", async () => {
    const user = userEvent.setup();
    renderDialog();

    await user.click(screen.getByTestId("settings-tab-notifications"));
    expect(
      screen.getByRole("switch", { name: "Desktop notifications" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Sound" })).toBeInTheDocument();
  });

  it("shows the installed Pi version and signed-in accounts", async () => {
    mockPi({ version: "1.10.0", cliPath: "/opt/homebrew/bin/pi" });
    renderDialog("agent");

    expect(await screen.findByText("1.10.0")).toBeInTheDocument();
    expect(screen.getByTestId("pi-agent-mode")).toHaveTextContent("Pi CLI");
    expect(screen.getByText("/opt/homebrew/bin/pi")).toBeInTheDocument();
    expect(screen.getByText("Signed in to Claude.")).toBeInTheDocument();
    expect(screen.queryByTestId("pi-install-command")).toBeNull();
  });

  it("does not prompt for a system upgrade when chat uses bundled Pi", async () => {
    mockPi({ version: "0.82.1" });
    renderDialog("agent");

    expect(await screen.findByText("0.82.1")).toBeInTheDocument();
    expect(screen.queryByTestId("pi-install-command")).toBeNull();
  });

  it("explains how to install Pi while the mock agent is running", async () => {
    mockPi({ isInstalled: false }, "mock");
    renderDialog("agent");

    expect(await screen.findByText("Not installed")).toBeInTheDocument();
    expect(screen.getByTestId("pi-agent-mode")).toHaveTextContent("Mock agent");
    expect(screen.getByTestId("pi-install-command")).toHaveTextContent(
      "npm install -g",
    );
  });

  it("initial defaults match the shared default snapshot", () => {
    renderDialog();
    expect(screen.getByLabelText("Font size")).toHaveValue(
      DEFAULT_UI_SETTINGS.fontSize,
    );
  });
});
