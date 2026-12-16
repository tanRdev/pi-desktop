import { cn } from "@pi-desktop/ui";
import type * as React from "react";
import type { CommandSearchHit } from "./command-registry";

export const LIST_ITEM_ID = (id: string) => `pi-cmd-item-${id}`;

export function HintKey({ label, text }: { label: string; text: string }) {
  return (
    <span className="flex items-center gap-1">
      <kbd
        className={cn(
          "inline-flex items-center rounded-sm px-1.5 py-0.5",
          "border border-white/[0.06] bg-white/[0.02]",
          "text-xs text-white/55",
        )}
      >
        {label}
      </kbd>
      <span>{text}</span>
    </span>
  );
}

type CommandRowProps = {
  readonly hit: CommandSearchHit;
  readonly selected: boolean;
  /** Pointer moves only, so a resting cursor never steals the selection. */
  readonly onMouseMove: () => void;
  readonly onClick: (modifier: boolean) => void;
};

export function CommandRow({
  hit,
  selected,
  onMouseMove,
  onClick,
}: CommandRowProps) {
  const { command, matchIndices } = hit;
  return (
    <div
      id={LIST_ITEM_ID(command.id)}
      role="option"
      tabIndex={-1}
      aria-selected={selected}
      data-cmd-id={command.id}
      data-testid={`command-row-${command.id}`}
      data-selected={selected ? "true" : "false"}
      onMouseMove={onMouseMove}
      onMouseDown={(e) => {
        // prevent blur of input before click handler fires
        e.preventDefault();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick(e.metaKey || e.ctrlKey);
        }
      }}
      onClick={(e) => onClick(e.metaKey || e.ctrlKey)}
      className={cn(
        "flex items-center gap-3 px-4 py-2 cursor-pointer select-none",
        "text-sm text-white/70",
        selected
          ? "bg-white/[0.06] text-white"
          : "hover:bg-white/[0.06] hover:text-white/90",
      )}
    >
      {command.icon ? (
        <span className="shrink-0 text-white/55">{command.icon}</span>
      ) : null}
      <div className="flex flex-1 flex-col min-w-0">
        <span className="truncate">
          <HighlightedText text={command.title} indices={matchIndices} />
        </span>
        {command.subtitle ? (
          <span className="truncate text-sm text-white/60">
            {command.subtitle}
          </span>
        ) : null}
      </div>
      {command.shortcut ? (
        <kbd
          className={cn(
            "shrink-0 rounded-sm px-1.5 py-0.5",
            "border border-white/[0.06] bg-white/[0.02]",
            "text-xs text-white/55 tracking-wide",
          )}
        >
          {command.shortcut}
        </kbd>
      ) : null}
    </div>
  );
}

function HighlightedText({
  text,
  indices,
}: {
  text: string;
  indices: ReadonlyArray<number>;
}) {
  if (indices.length === 0) return <>{text}</>;
  const set = new Set(indices);
  const out: React.ReactNode[] = [];
  let buffer = "";
  let bufferKind: "match" | "plain" | null = null;
  let segmentStart = 0;

  const flush = (endExclusive: number) => {
    if (buffer.length === 0) return;
    if (bufferKind === "match") {
      out.push(
        <mark
          key={`m-${segmentStart}-${endExclusive}`}
          className="bg-transparent text-white font-medium"
        >
          {buffer}
        </mark>,
      );
    } else {
      out.push(<span key={`p-${segmentStart}-${endExclusive}`}>{buffer}</span>);
    }
    buffer = "";
  };

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i] ?? "";
    const kind: "match" | "plain" = set.has(i) ? "match" : "plain";
    if (bufferKind === null) {
      bufferKind = kind;
      segmentStart = i;
      buffer = ch;
    } else if (bufferKind === kind) {
      buffer += ch;
    } else {
      flush(i);
      bufferKind = kind;
      segmentStart = i;
      buffer = ch;
    }
  }
  flush(text.length);
  return <>{out}</>;
}
