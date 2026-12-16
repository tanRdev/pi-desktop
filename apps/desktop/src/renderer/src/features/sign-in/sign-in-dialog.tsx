import { Button } from "@pi-desktop/ui";
import type {
  AppDialogsController,
  OAuthDialogState,
} from "@/app-shell/use-app-dialogs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CheckCircle } from "@/components/ui/phosphor-icons";
import { ProviderIcon } from "@/components/ui/provider-icon";
import {
  getSignInName,
  getSignInPlan,
  sortSignInProviders,
} from "./sign-in-providers";

export interface SignInDialogProps {
  state: OAuthDialogState;
  onOpenChange: (open: boolean) => void;
  onSubmit: AppDialogsController["submitOAuthDialog"];
}

/** Every account Pi can use, with sign-in and sign-out in one place. */
export function SignInDialog({
  state,
  onOpenChange,
  onSubmit,
}: SignInDialogProps) {
  return (
    <Dialog open={state.open} onOpenChange={onOpenChange}>
      <DialogContent
        className="gap-0 sm:max-w-[480px]"
        data-testid="sign-in-dialog"
      >
        <DialogHeader>
          <DialogTitle>Accounts</DialogTitle>
          <DialogDescription>
            Sign in with a subscription you already have. Accounts are shared
            with Pi in your terminal.
          </DialogDescription>
        </DialogHeader>
        <ul className="max-h-[60vh] overflow-y-auto p-2">
          {state.providers.length === 0 ? (
            <li className="px-4 py-10 text-center text-sm text-white/60">
              Pi did not list any accounts. Close this and try again.
            </li>
          ) : null}
          {sortSignInProviders(state.providers).map((provider) => {
            const name = getSignInName(provider.id);
            return (
              <li
                key={provider.id}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-white/[0.04]"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-white">
                  <ProviderIcon providerId={provider.id} className="size-5" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-base font-medium text-white/90">
                    {name}
                  </span>
                  {provider.isAuthenticated ? (
                    <span className="flex items-center gap-1 text-xs text-[var(--color-success)]">
                      <CheckCircle weight="fill" className="size-3.5" />
                      Signed in
                    </span>
                  ) : (
                    <span className="truncate text-xs text-white/55">
                      {getSignInPlan(provider)}
                    </span>
                  )}
                </span>
                {provider.isAuthenticated ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={state.isBusy}
                    aria-label={`Sign out of ${name}`}
                    onClick={() => void onSubmit(provider.id, "logout")}
                  >
                    Sign out
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={state.isBusy}
                    aria-label={`Sign in with ${name}`}
                    onClick={() => void onSubmit(provider.id, "login")}
                  >
                    Sign in
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
