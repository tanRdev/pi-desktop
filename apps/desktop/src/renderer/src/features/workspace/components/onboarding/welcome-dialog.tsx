import { Button, cn } from "@pi-desktop/ui";
import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CheckCircle,
  ICON_SIZE_MD,
  ICON_SIZE_XL,
  Keyboard,
  Lightning,
  Pi,
} from "@/components/ui/phosphor-icons";
import type { RegisteredShortcut } from "@/lib/keyboard";
import {
  detectPlatform,
  formatShortcut,
  globalShortcutRegistry,
} from "@/lib/keyboard";
import { ChooseWorkspaceStep } from "./choose-workspace-step";

const ONBOARDING_KEY = "pi-desktop:has-onboarded";
const TOTAL_STEPS = 4;

export type WelcomeDialogProps = {
  open: boolean;
  onComplete: () => void;
};

function useShortcuts(): ReadonlyArray<RegisteredShortcut> {
  return React.useMemo(() => globalShortcutRegistry.list(), []);
}

function StepIndicators({
  current,
  total,
}: {
  current: number;
  total: number;
}) {
  return (
    <div className="flex items-center justify-center gap-2 py-2">
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          data-testid={`step-dot-${i}`}
          className={cn(
            "inline-block size-1.5 rounded-full transition-colors duration-[var(--duration-fast)]",
            i === current
              ? "bg-white/80"
              : i < current
                ? "bg-white/40"
                : "bg-white/10",
          )}
        />
      ))}
    </div>
  );
}

function WelcomeStep() {
  return (
    <div className="flex flex-col items-center gap-5 px-6 py-8">
      <div className="flex size-16 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.06]">
        <Pi className={ICON_SIZE_XL} />
      </div>
      <div className="flex flex-col items-center gap-2 text-center">
        <h2 className="text-lg font-semibold text-white">
          Welcome to Pi Desktop
        </h2>
        <p className="max-w-[320px] text-base leading-relaxed text-white/65">
          Ask Pi about your code, let it make changes, and review them, all in
          one window.
        </p>
      </div>
    </div>
  );
}

function groupShortcuts(
  shortcuts: ReadonlyArray<RegisteredShortcut>,
): Array<[string, RegisteredShortcut[]]> {
  const groups = new Map<string, RegisteredShortcut[]>();
  for (const s of shortcuts) {
    const bucket = groups.get(s.group);
    if (bucket === undefined) groups.set(s.group, [s]);
    else bucket.push(s);
  }
  return Array.from(groups.entries()).sort(([a], [b]) => a.localeCompare(b));
}

function ShortcutsStep() {
  const shortcuts = useShortcuts();
  const platform = React.useMemo(() => detectPlatform(), []);
  const groups = React.useMemo(() => groupShortcuts(shortcuts), [shortcuts]);

  return (
    <div className="flex flex-col items-center gap-4 px-6 py-6">
      <Keyboard className={cn(ICON_SIZE_XL, "text-white/70")} />
      <h2 className="text-lg font-semibold text-white">Keyboard shortcuts</h2>
      {groups.length === 0 ? (
        <p className="text-sm text-white/55">No shortcuts registered yet.</p>
      ) : (
        <div className="w-full max-h-[200px] overflow-y-auto space-y-3">
          {groups.map(([groupName, items]) => (
            <section key={groupName} className="space-y-1">
              <h3 className="text-xs font-medium tracking-wide text-white/60">
                {groupName}
              </h3>
              <ul className="space-y-0.5">
                {items.slice(0, 5).map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-center justify-between gap-3 py-0.5"
                  >
                    <span className="text-sm text-white/70">
                      {entry.description}
                    </span>
                    <span className="flex gap-1">
                      {entry.parsed.map((p, idx) => (
                        <kbd
                          key={`${entry.id}-${idx}`}
                          className={cn(
                            "px-1.5 py-0.5 rounded-sm",
                            "border border-white/[0.08]",
                            "bg-white/[0.06]",
                            "text-xs font-mono text-white/60",
                          )}
                        >
                          {formatShortcut(p, platform)}
                        </kbd>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function AllSetStep() {
  return (
    <div className="flex flex-col items-center gap-5 px-6 py-8">
      <CheckCircle className={cn(ICON_SIZE_XL, "text-white/70")} />
      <div className="flex flex-col items-center gap-2 text-center">
        <h2 className="text-lg font-semibold text-white">
          You&apos;re all set!
        </h2>
        <p className="max-w-[320px] text-base leading-relaxed text-white/65">
          Start a thread and ask Pi anything about your code. If Pi needs an
          account, you can sign in right above the message box.
        </p>
      </div>
    </div>
  );
}

export function WelcomeDialog({
  open,
  onComplete,
}: WelcomeDialogProps): React.ReactElement {
  const [step, setStep] = React.useState(0);

  const next = React.useCallback(() => {
    setStep((s) => {
      if (s >= TOTAL_STEPS - 1) return s;
      return s + 1;
    });
  }, []);

  const prev = React.useCallback(() => {
    setStep((s) => {
      if (s <= 0) return s;
      return s - 1;
    });
  }, []);

  const complete = React.useCallback(() => {
    try {
      globalThis.localStorage.setItem(ONBOARDING_KEY, "true");
    } catch {}
    onComplete();
  }, [onComplete]);

  const handleEscape = React.useCallback(() => {
    complete();
  }, [complete]);

  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent) => {
      // Enter on a focused button presses that button, not "Next".
      const isOnButton =
        event.target instanceof Element && event.target.closest("button");
      if (event.key === "Enter" && !isOnButton) {
        event.preventDefault();
        if (step < TOTAL_STEPS - 1) {
          next();
        } else {
          complete();
        }
      }
      if (event.key === "Escape") {
        event.preventDefault();
        handleEscape();
      }
    },
    [step, next, complete, handleEscape],
  );

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        complete();
      }
    },
    [complete],
  );

  const isLast = step === TOTAL_STEPS - 1;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        data-testid="welcome-dialog"
        className="sm:max-w-[480px] w-[min(480px,calc(100vw-2rem))]"
        onKeyDown={handleKeyDown}
      >
        <DialogTitle className="sr-only">Welcome to Pi Desktop</DialogTitle>
        <DialogDescription className="sr-only">
          Onboarding wizard for first-time users.
        </DialogDescription>

        <div data-step={step}>
          {step === 0 && <WelcomeStep />}
          {step === 1 && <ShortcutsStep />}
          {step === 2 && <ChooseWorkspaceStep onWorkspaceSelected={complete} />}
          {step === 3 && <AllSetStep />}
        </div>

        <StepIndicators current={step} total={TOTAL_STEPS} />

        <DialogFooter className="flex-row items-center justify-between sm:justify-between">
          <div className="flex gap-2">
            {step > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="default"
                onClick={prev}
                data-testid="onboarding-back"
              >
                Back
              </Button>
            )}
            {step < TOTAL_STEPS - 1 && (
              <Button
                type="button"
                variant="ghost"
                size="default"
                onClick={complete}
                data-testid="onboarding-skip"
              >
                Skip
              </Button>
            )}
          </div>
          <div>
            {isLast ? (
              <Button
                type="button"
                variant="default"
                size="default"
                autoFocus
                onClick={complete}
                data-testid="onboarding-get-started"
              >
                <Lightning className={ICON_SIZE_MD} />
                Get Started
              </Button>
            ) : (
              <Button
                type="button"
                variant="default"
                size="default"
                autoFocus
                onClick={next}
                data-testid="onboarding-next"
              >
                Next
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export { ONBOARDING_KEY };
