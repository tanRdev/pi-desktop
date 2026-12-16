import { ArrowsLeftRight } from "@phosphor-icons/react";
import type * as React from "react";
import {
  ArrowDown,
  ArrowUp,
  GitMerge,
  GitPullRequest,
  PencilSimple,
} from "@/components/ui/phosphor-icons";

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

/** Icon and plain-words label for a worktree's Git state. */
export function getWorktreeGitState({
  ahead,
  behind,
  isDirty,
  prStatus,
}: {
  ahead: number;
  behind: number;
  isDirty: boolean;
  prStatus: string | null;
}): { icon: React.ReactNode; label: string } {
  if (prStatus === "merged") {
    return {
      icon: <GitMerge className="size-4 text-violet-300" />,
      label: "Pull request merged",
    };
  }
  if (prStatus === "open") {
    return {
      icon: <GitPullRequest className="size-4 text-sky-400" />,
      label: "Pull request open",
    };
  }
  if (ahead > 0 && behind > 0) {
    return {
      icon: <ArrowsLeftRight className="size-4 text-sky-300" />,
      label: `${plural(ahead, "commit")} to push, ${behind} to pull`,
    };
  }
  if (ahead > 0) {
    return {
      icon: <ArrowUp className="size-4 text-[var(--color-accent)]" />,
      label: `${plural(ahead, "commit")} to push`,
    };
  }
  if (behind > 0) {
    return {
      icon: <ArrowDown className="size-4 text-sky-300" />,
      label: `${plural(behind, "commit")} to pull`,
    };
  }
  if (isDirty) {
    return {
      icon: <PencilSimple className="size-4 text-amber-300" />,
      label: "Uncommitted changes",
    };
  }
  // A clean worktree needs no icon: only states that want attention get one.
  return { icon: null, label: "No changes" };
}
