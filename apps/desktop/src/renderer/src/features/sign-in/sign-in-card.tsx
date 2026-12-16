import { Button } from "@pi-desktop/ui";
import { SignIn } from "@/components/ui/phosphor-icons";
import { ProviderIcon } from "@/components/ui/provider-icon";
import { FEATURED_SIGN_INS } from "./sign-in-providers";

export interface SignInCardProps {
  /** Starts signing in; without an id, shows every account Pi supports. */
  onSignIn: (providerId?: string) => void;
}

/** Sits above the message box while Pi has no account to answer with. */
export function SignInCard({ onSignIn }: SignInCardProps) {
  return (
    <section
      data-testid="sign-in-card"
      aria-label="Sign in to Pi"
      className="mx-auto mb-3 flex w-full max-w-3xl flex-col gap-3 rounded-2xl border border-[var(--color-accent)]/30 bg-[var(--color-accent)]/[0.06] p-4"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[var(--color-accent)]/15 text-[var(--color-accent)]">
          <SignIn aria-hidden="true" className="size-5" />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-md font-semibold text-white">
            Sign in to start using Pi
          </h2>
          <p className="text-sm text-white/70">
            Use a subscription you already have. API keys set up in Pi work too.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {FEATURED_SIGN_INS.map(({ id, name }) => (
          <Button
            key={id}
            type="button"
            variant="secondary"
            data-testid={`sign-in-${id}`}
            onClick={() => onSignIn(id)}
          >
            <ProviderIcon providerId={id} className="size-4" />
            {name}
          </Button>
        ))}
        <Button
          type="button"
          variant="ghost"
          data-testid="sign-in-more"
          onClick={() => onSignIn()}
        >
          More accounts
        </Button>
      </div>
    </section>
  );
}
