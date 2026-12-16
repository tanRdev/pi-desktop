import { cn } from "@pi-desktop/ui";
import type * as React from "react";

export interface LoaderProps extends React.HTMLAttributes<HTMLDivElement> {
  label?: string;
  size?: "sm" | "md";
}

export function Loader({
  label = "Loading",
  size = "sm",
  className,
  ...props
}: LoaderProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 font-medium tracking-wide text-white/60",
        size === "sm" ? "text-xs" : "text-xs",
        className,
      )}
      {...props}
    >
      <span className="inline-flex items-center gap-1" aria-hidden="true">
        {[0, 1, 2].map((index) => (
          <span
            key={index}
            className="size-1.5 rounded-full bg-current motion-safe:animate-[pulse_900ms_ease-in-out_infinite]"
            style={{ animationDelay: `${index * 120}ms` }}
          />
        ))}
      </span>
      <span>{label}</span>
    </div>
  );
}
