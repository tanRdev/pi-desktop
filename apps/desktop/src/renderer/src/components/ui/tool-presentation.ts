import {
  FileText,
  Folder,
  Globe,
  type Icon,
  MagnifyingGlass,
  PencilSimple,
  TerminalWindow,
  Wrench,
} from "@phosphor-icons/react";

export interface ToolPresentation {
  /** Past tense, for a finished step: "Read file". */
  label: string;
  runningLabel: string;
  Icon: Icon;
  color: string;
}

const READ = "text-sky-300";
const CHANGE = "text-[var(--color-accent)]";
const RUN = "text-amber-300";

const TOOLS: Record<string, ToolPresentation> = {
  read: {
    label: "Read file",
    runningLabel: "Reading file",
    Icon: FileText,
    color: READ,
  },
  ls: {
    label: "Listed files",
    runningLabel: "Listing files",
    Icon: Folder,
    color: READ,
  },
  find: {
    label: "Found files",
    runningLabel: "Finding files",
    Icon: MagnifyingGlass,
    color: READ,
  },
  grep: {
    label: "Searched code",
    runningLabel: "Searching code",
    Icon: MagnifyingGlass,
    color: READ,
  },
  bash: {
    label: "Ran command",
    runningLabel: "Running command",
    Icon: TerminalWindow,
    color: RUN,
  },
  edit: {
    label: "Edited file",
    runningLabel: "Editing file",
    Icon: PencilSimple,
    color: CHANGE,
  },
  write: {
    label: "Wrote file",
    runningLabel: "Writing file",
    Icon: PencilSimple,
    color: CHANGE,
  },
  web_search: {
    label: "Searched the web",
    runningLabel: "Searching the web",
    Icon: Globe,
    color: READ,
  },
};

/** Plain words, an icon and a color for one of Pi's tools. */
export function getToolPresentation(toolName: string): ToolPresentation {
  return (
    TOOLS[toolName.toLowerCase()] ?? {
      label: toolName,
      runningLabel: toolName,
      Icon: Wrench,
      color: "text-white/60",
    }
  );
}
