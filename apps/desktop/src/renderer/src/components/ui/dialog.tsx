"use client";

import { cn } from "@pi-desktop/ui";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import * as React from "react";
import { ICON_SIZE_MD, X } from "@/components/ui/phosphor-icons";
import { trapFocus } from "@/lib/a11y/focus-trap";
import { useFocusRestoration } from "@/lib/a11y/use-focus-restoration";

const Dialog = DialogPrimitive.Root;

const DialogTrigger = DialogPrimitive.Trigger;

const DialogPortal = DialogPrimitive.Portal;

const DialogClose = DialogPrimitive.Close;

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    data-pi-dialog-overlay="true"
    aria-hidden="true"
    className={cn(
      "fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px]",
      "motion-reduce:animate-none",
      className,
    )}
    {...props}
  />
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
    /** For dialogs with their own header row and an Esc hint. */
    hideCloseButton?: boolean;
  }
>(
  (
    { className, children, hideCloseButton = false, ...props },
    forwardedRef,
  ) => {
    const contentRef = React.useRef<HTMLDivElement | null>(null);

    React.useImperativeHandle(forwardedRef, () => {
      if (!contentRef.current) {
        throw new Error("Dialog content ref is not available yet");
      }

      return contentRef.current;
    });

    useFocusRestoration(true);

    React.useEffect(() => {
      const el = contentRef.current;
      if (!el) return;
      const release = trapFocus(el);
      return release;
    }, []);

    return (
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          ref={contentRef}
          data-pi-dialog-content="true"
          className={cn(
            "fixed z-50 grid w-full max-w-lg max-h-[calc(100vh-2rem)] overflow-y-auto gap-0 rounded-xl border border-white/[0.08] bg-[var(--color-bg-secondary)] p-0 shadow-[0_24px_64px_rgba(0,0,0,0.55)] outline-none ring-0 focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 backdrop-blur-xl",
            className,
          )}
          style={{
            left: "50%",
            top: "50%",
            transform: "translate(-50%, -50%)",
          }}
          {...props}
        >
          {children}
          {hideCloseButton ? null : (
            <DialogPrimitive.Close
              aria-label="Close"
              className={cn(
                "absolute right-0 top-0 p-3 text-white/60 transition-all duration-150",
                "hover:text-white/70 hover:bg-white/[0.06]",
                "focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:pointer-events-none",
                "data-[state=open]:bg-white/[0.06]",
              )}
            >
              <X className={ICON_SIZE_MD} />
              <span className="sr-only">Close</span>
            </DialogPrimitive.Close>
          )}
        </DialogPrimitive.Content>
      </DialogPortal>
    );
  },
);
DialogContent.displayName = DialogPrimitive.Content.displayName;

const DialogHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col space-y-1 px-6 py-4",
      "bg-[var(--color-bg-secondary)]",
      "border-b border-white/[0.06]",
      className,
    )}
    {...props}
  />
);
DialogHeader.displayName = "DialogHeader";

const DialogFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col-reverse sm:flex-row sm:justify-end gap-2 px-6 py-4",
      "bg-[var(--color-bg-secondary)]",
      "border-t border-white/[0.06]",
      className,
    )}
    {...props}
  />
);
DialogFooter.displayName = "DialogFooter";

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn("text-md font-semibold text-white", className)}
    {...props}
  />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-sm text-white/65", className)}
    {...props}
  />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
