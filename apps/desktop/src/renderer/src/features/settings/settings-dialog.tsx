import { cn } from "@pi-desktop/ui";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Bell,
  Download,
  Faders,
  Gear,
  Keyboard,
  PaintBrush,
  Robot,
  ShieldLock,
  TerminalWindow,
} from "@/components/ui/phosphor-icons";
import { AgentSection } from "./sections/agent";
import { AppearanceSection } from "./sections/appearance";
import { DangerZoneSection } from "./sections/danger-zone";
import { EditorSection } from "./sections/editor";
import { NotificationsSection } from "./sections/notifications";
import { ShortcutsSection } from "./sections/shortcuts";
import { TerminalSection } from "./sections/terminal";
import { UpdatesSection } from "./sections/updates";
import { useSettings } from "./use-settings";

export type SectionId =
  | "appearance"
  | "editor"
  | "terminal"
  | "shortcuts"
  | "agent"
  | "notifications"
  | "updates"
  | "danger-zone";

const SECTIONS: Array<{
  id: SectionId;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "agent", label: "Pi", Icon: Robot },
  { id: "appearance", label: "Appearance", Icon: PaintBrush },
  { id: "editor", label: "Editor", Icon: Faders },
  { id: "terminal", label: "Terminal", Icon: TerminalWindow },
  { id: "shortcuts", label: "Shortcuts", Icon: Keyboard },
  { id: "notifications", label: "Notifications", Icon: Bell },
  { id: "updates", label: "Updates", Icon: Download },
  { id: "danger-zone", label: "Danger zone", Icon: ShieldLock },
];

export const DEFAULT_SECTION: SectionId = "agent";

export function isSectionId(value: unknown): value is SectionId {
  return SECTIONS.some((section) => section.id === value);
}

export function SettingsDialog({
  open,
  onOpenChange,
  activeSection,
  onSectionChange: setActiveSection,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeSection: SectionId;
  onSectionChange: (section: SectionId) => void;
}) {
  const { settings, update, reset } = useSettings();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="settings-dialog"
        className="sm:max-w-3xl w-[min(860px,calc(100vw-2rem))] p-0"
      >
        <DialogHeader className="flex-row items-center gap-2">
          <Gear className="size-4 text-white/70" />
          <div className="flex flex-col gap-0.5">
            <DialogTitle>Settings</DialogTitle>
            <DialogDescription>
              Preferences are saved automatically.
            </DialogDescription>
          </div>
        </DialogHeader>
        <div className="grid grid-cols-[180px_1fr] min-h-[420px]">
          <nav
            aria-label="Settings sections"
            className="flex flex-col gap-0.5 border-r border-white/[0.06] bg-[var(--color-bg-secondary)] p-2"
          >
            {SECTIONS.map(({ id, label, Icon }) => {
              const isActive = id === activeSection;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  data-section={id}
                  data-testid={`settings-tab-${id}`}
                  onClick={() => setActiveSection(id)}
                  className={cn(
                    "flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm transition-colors outline-none",
                    isActive
                      ? "bg-white/[0.08] text-white/90"
                      : "text-white/60 hover:bg-white/[0.06] hover:text-white/80",
                  )}
                >
                  <Icon className="size-4" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
          <div
            data-testid="settings-panel"
            data-active-section={activeSection}
            className="flex flex-col gap-6 overflow-y-auto bg-[var(--color-bg-primary)] px-6 py-5"
          >
            {activeSection === "appearance" ? (
              <AppearanceSection settings={settings} update={update} />
            ) : null}
            {activeSection === "editor" ? (
              <EditorSection settings={settings} update={update} />
            ) : null}
            {activeSection === "terminal" ? (
              <TerminalSection settings={settings} update={update} />
            ) : null}
            {activeSection === "shortcuts" ? <ShortcutsSection /> : null}
            {activeSection === "agent" ? (
              <AgentSection onClose={() => onOpenChange(false)} />
            ) : null}
            {activeSection === "notifications" ? (
              <NotificationsSection />
            ) : null}
            {activeSection === "updates" ? <UpdatesSection /> : null}
            {activeSection === "danger-zone" ? (
              <DangerZoneSection onResetPreferences={reset} />
            ) : null}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
