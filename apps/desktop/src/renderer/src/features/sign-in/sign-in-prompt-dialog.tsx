import { Button } from "@pi-desktop/ui";
import type {
  AppDialogsController,
  OAuthPromptDialogState,
} from "@/app-shell/use-app-dialogs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ArrowUpRight, CircleNotch } from "@/components/ui/phosphor-icons";
import { getSignInName } from "./sign-in-providers";

export interface SignInPromptDialogProps {
  state: OAuthPromptDialogState;
  onOpenChange: (open: boolean) => void;
  onInputChange: (value: string) => void;
  onSubmit: AppDialogsController["submitOAuthPromptDialog"];
  onCancel: () => Promise<void>;
  onOpenPage: () => Promise<void>;
  onCopyCode: () => Promise<void>;
}

/** What Pi needs from the user to finish a sign-in: a code, text or a choice. */
export function SignInPromptDialog({
  state,
  onOpenChange,
  onInputChange,
  onSubmit,
  onCancel,
  onOpenPage,
  onCopyCode,
}: SignInPromptDialogProps) {
  const { request, isSubmitting } = state;
  const name = request ? getSignInName(request.providerId) : "your account";
  const pageUrl = request?.verificationUri ?? request?.authUrl ?? null;
  const needsText = request && !request.userCode && !request.options;

  return (
    <Dialog open={state.open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" data-testid="oauth-prompt-dialog">
        <DialogHeader>
          <DialogTitle>Sign in with {name}</DialogTitle>
          <DialogDescription className="whitespace-pre-line break-words">
            {request?.message ??
              "Finish signing in in your browser, then continue here."}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3 px-6 py-5">
          {request?.userCode ? (
            <>
              <output
                data-testid="oauth-prompt-user-code"
                className="block rounded-lg border border-white/[0.1] bg-[var(--color-bg-code)] py-4 text-center font-mono text-xl font-semibold tracking-[0.15em] text-white select-text"
              >
                {request.userCode}
              </output>
              <Button
                type="button"
                data-testid="oauth-prompt-open-url"
                onClick={() => {
                  void onCopyCode().then(onOpenPage);
                }}
              >
                Copy code and open the page
                <ArrowUpRight className="size-4" />
              </Button>
              <p className="flex items-center justify-center gap-2 text-xs text-white/60">
                <CircleNotch className="size-3.5 animate-spin motion-reduce:animate-none" />
                Waiting for you to approve it in the browser
              </p>
            </>
          ) : null}

          {request?.options?.map((option) => (
            <Button
              key={option.id}
              type="button"
              variant="secondary"
              disabled={isSubmitting}
              onClick={() => void onSubmit(option.id)}
            >
              {option.label}
            </Button>
          ))}

          {needsText ? (
            <>
              {pageUrl ? (
                <Button
                  type="button"
                  variant="secondary"
                  data-testid="oauth-prompt-open-url"
                  onClick={() => void onOpenPage()}
                >
                  Open the sign-in page again
                  <ArrowUpRight className="size-4" />
                </Button>
              ) : null}
              <input
                id="oauth-prompt-input"
                data-testid="oauth-prompt-input"
                aria-label="Code or address from the sign-in page"
                value={state.inputValue}
                disabled={isSubmitting}
                onChange={(event) => onInputChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  void onSubmit();
                }}
                className="w-full rounded-md border border-white/[0.1] bg-[var(--color-bg-code)] px-3 py-2 text-sm text-white/90 outline-none placeholder:text-white/50 focus:border-white/[0.2] focus:ring-1 focus:ring-white/[0.1]"
                placeholder="Paste the code or address here"
              />
              {pageUrl ? (
                <p className="text-xs text-white/60">
                  This closes by itself once the browser finishes. Paste the
                  code only if it doesn’t.
                </p>
              ) : null}
            </>
          ) : null}
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            data-testid="oauth-prompt-cancel"
            disabled={isSubmitting}
            onClick={() => void onCancel()}
          >
            Cancel
          </Button>
          {needsText ? (
            <Button
              type="button"
              data-testid="oauth-prompt-submit"
              disabled={isSubmitting}
              onClick={() => void onSubmit()}
            >
              Continue
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
