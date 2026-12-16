import { Robot } from "@/components/ui/phosphor-icons";
import { openSettings } from "@/features/settings/open-settings";

/**
 * Sits above the composer while the built-in mock agent is answering, so
 * simulated replies are never mistaken for a real model.
 */
export function MockAgentNotice() {
  return (
    <div
      data-testid="mock-agent-notice"
      className="mx-auto mb-2 flex w-full max-w-3xl items-center gap-2 rounded-md border border-amber-400/20 bg-amber-400/[0.06] px-3 py-1.5 text-sm text-amber-200/80"
    >
      <Robot aria-hidden="true" className="size-4 shrink-0" />
      <span className="min-w-0 flex-1">
        Mock agent: replies are simulated and no model is called.
      </span>
      <button
        type="button"
        onClick={() => openSettings("agent")}
        className="shrink-0 rounded-sm px-1.5 py-0.5 text-amber-200 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-200/60"
      >
        Set up Pi
      </button>
    </div>
  );
}
