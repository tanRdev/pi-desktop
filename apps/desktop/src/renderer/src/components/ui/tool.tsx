"use client";

import { CaretRight, CircleNotch, XCircle } from "@phosphor-icons/react";
import { cn } from "@pi-desktop/ui";
import { useState } from "react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { getToolPresentation } from "./tool-presentation";

export type ToolPart = {
  type: string;
  state:
    | "input-streaming"
    | "input-available"
    | "output-available"
    | "output-error";
  input?: Record<string, unknown>;
  output?: Record<string, unknown>;
  toolCallId?: string;
  errorText?: string;
};

export type ToolProps = {
  toolPart: ToolPart;
  defaultOpen?: boolean;
  className?: string;
};

function formatValue(value: unknown): string {
  return typeof value === "string"
    ? value
    : (JSON.stringify(value, null, 2) ?? "");
}

/** Pi sends a tool's output as one transcript; show that text as it is. */
function formatOutput(output: Record<string, unknown>): string {
  return formatValue(
    typeof output.transcript === "string" ? output.transcript : output,
  );
}

/** First line that says something; a lone bracket does not. */
function getPreview(text: string): string {
  return (
    text
      .split("\n")
      .find((line) => /[\p{L}\p{N}]/u.test(line))
      ?.trim() ?? ""
  );
}

/** One step Pi took: a single line that opens to show what came back. */
export function Tool({ toolPart, defaultOpen = false, className }: ToolProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const { state, input, output, errorText } = toolPart;
  const isRunning = state === "input-streaming";
  const hasFailed = state === "output-error";
  const { label, runningLabel, Icon, color } = getToolPresentation(
    toolPart.type,
  );
  const text = hasFailed
    ? (errorText ?? "")
    : output
      ? formatOutput(output)
      : "";
  const inputText = input && Object.keys(input).length > 0 ? input : null;

  return (
    <Collapsible
      open={isOpen}
      onOpenChange={setIsOpen}
      className={cn("-mx-2 select-none", className)}
    >
      <CollapsibleTrigger asChild>
        <button
          type="button"
          className={cn(
            "group/tool flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-sm",
            "transition-colors duration-[var(--duration-fast)] hover:bg-white/[0.05]",
            "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30",
          )}
        >
          {isRunning ? (
            <CircleNotch
              aria-hidden="true"
              weight="bold"
              className="size-4 shrink-0 animate-spin text-[var(--color-accent)] motion-reduce:animate-none"
            />
          ) : hasFailed ? (
            <XCircle
              aria-hidden="true"
              weight="fill"
              className="size-4 shrink-0 text-red-300"
            />
          ) : (
            <Icon aria-hidden="true" className={cn("size-4 shrink-0", color)} />
          )}
          <span
            className={cn(
              "shrink-0 font-medium",
              hasFailed ? "text-red-300" : "text-white/80",
            )}
          >
            {isRunning ? runningLabel : label}
            {hasFailed ? " failed" : ""}
          </span>
          {isOpen ? null : (
            <span className="min-w-0 truncate font-mono text-xs text-white/55">
              {getPreview(text)}
            </span>
          )}
          <CaretRight
            aria-hidden="true"
            weight="bold"
            className={cn(
              "ml-auto size-3 shrink-0 text-white/50 transition-transform duration-[var(--duration-fast)]",
              isOpen && "rotate-90",
            )}
          />
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent
        className={cn(
          "overflow-hidden",
          "data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down",
        )}
      >
        <pre
          className={cn(
            "mx-2 mb-2 mt-1 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-lg border bg-[var(--color-bg-code)] p-3 font-mono text-xs leading-relaxed select-text",
            hasFailed
              ? "border-red-400/20 text-red-200"
              : "border-white/[0.07] text-white/80",
          )}
        >
          {inputText ? `${formatValue(inputText)}\n\n` : null}
          {text || (isRunning ? "Working…" : "No output")}
        </pre>
      </CollapsibleContent>
    </Collapsible>
  );
}
