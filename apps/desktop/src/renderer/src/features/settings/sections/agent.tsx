import type { PiDiscoveryResult, ShellAgentMode } from "@pi-desktop/shared";
import { Button } from "@pi-desktop/ui";
import { Copy } from "@/components/ui/phosphor-icons";
import { getSignInName } from "@/features/sign-in/sign-in-providers";
import { toast } from "@/lib/toast";
import { SettingsRow, SettingsSection } from "../controls";
import { isOlderThanTestedPi, TESTED_PI_VERSION } from "../pi-version";
import { usePiStatus } from "../use-pi-status";

// From the Pi README. Installing it again also updates it.
const INSTALL_COMMAND =
  "npm install -g --ignore-scripts @earendil-works/pi-coding-agent";

const AGENT_MODES: Record<
  ShellAgentMode,
  { label: string; description: string }
> = {
  cli: {
    label: "Pi CLI",
    description: `Chat uses bundled Pi ${TESTED_PI_VERSION} unless you set PI_CLI_PATH.`,
  },
  sdk: {
    label: "Pi SDK",
    description: "Threads run on the copy of Pi built into this app.",
  },
  mock: {
    label: "Mock agent",
    description:
      "Replies are simulated. No model is called and nothing costs money.",
  },
  unknown: {
    label: "Not started",
    description: "Pi starts when you open a thread.",
  },
};

async function copyInstallCommand(): Promise<void> {
  try {
    await window.piDesktop.clipboard.writeText(INSTALL_COMMAND);
    toast.success("Install command copied");
  } catch {
    toast.error("Could not copy the command");
  }
}

function InstallCommand({ note }: { note: string }) {
  return (
    <div className="flex flex-col gap-2 py-3" data-testid="pi-install-command">
      <p className="text-sm leading-relaxed text-white/60">{note}</p>
      <div className="flex items-center gap-2 rounded-md border border-white/[0.08] bg-white/[0.03] py-1 pr-1 pl-3">
        <code className="!border-0 !bg-transparent !p-0 min-w-0 flex-1 truncate font-mono text-sm text-white/80 select-text">
          {INSTALL_COMMAND}
        </code>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Copy install command"
          onClick={() => void copyInstallCommand()}
        >
          <Copy className="size-4" />
        </Button>
      </div>
    </div>
  );
}

function getInstallNote(discovery: PiDiscoveryResult | null): string | null {
  if (!discovery) return null;
  if (!discovery.isInstalled) {
    return "Run this in a terminal to install Pi, then restart Pi Desktop.";
  }
  if (discovery.version && isOlderThanTestedPi(discovery.version)) {
    return `Pi Desktop is tested with Pi ${TESTED_PI_VERSION}. Run this in a terminal to update, then restart Pi Desktop.`;
  }
  return null;
}

function getVersionLabel(
  discovery: PiDiscoveryResult | null,
  isLoading: boolean,
): string {
  if (isLoading) return "Checking…";
  if (!discovery) return "Could not check";
  if (!discovery.isInstalled) return "Not installed";
  return discovery.version ?? "Version unknown";
}

export function AgentSection({ onClose }: { onClose: () => void }) {
  const { agentMode, discovery, providers, isLoading, refresh } = usePiStatus();
  const mode = AGENT_MODES[agentMode ?? "unknown"];
  const installNote = agentMode === "mock" ? getInstallNote(discovery) : null;
  const signedIn = providers?.filter((provider) => provider.isAuthenticated);

  const manageProviders = () => {
    onClose();
    window.dispatchEvent(
      new CustomEvent("pi:command", {
        detail: { commandId: "connect-provider" },
      }),
    );
  };

  return (
    <SettingsSection
      title="Pi"
      description="The agent that answers in your threads."
    >
      <SettingsRow label="Running on" description={mode.description}>
        <span data-testid="pi-agent-mode" className="text-sm text-white/80">
          {isLoading ? "Checking…" : mode.label}
        </span>
      </SettingsRow>
      <SettingsRow
        label="System Pi (optional)"
        description={discovery?.cliPath ?? undefined}
      >
        <div className="flex items-center gap-2">
          <span data-testid="pi-version" className="text-sm text-white/80">
            {getVersionLabel(discovery, isLoading)}
          </span>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isLoading}
            onClick={refresh}
          >
            Check again
          </Button>
        </div>
      </SettingsRow>
      {installNote ? <InstallCommand note={installNote} /> : null}
      <SettingsRow
        label="Accounts"
        description={
          isLoading
            ? "Checking…"
            : !signedIn
              ? "Could not read your sign-ins."
              : signedIn.length > 0
                ? `Signed in to ${signedIn.map((provider) => getSignInName(provider.id)).join(", ")}.`
                : "No account signed in. API keys set up in Pi still work."
        }
      >
        <Button
          type="button"
          variant={signedIn?.length === 0 ? "default" : "secondary"}
          size="sm"
          onClick={manageProviders}
        >
          {signedIn?.length === 0 ? "Sign in" : "Manage"}
        </Button>
      </SettingsRow>
      <SettingsRow
        label="Model"
        description="Change it with the model menu under the message box, or type /model."
      >
        {null}
      </SettingsRow>
    </SettingsSection>
  );
}
