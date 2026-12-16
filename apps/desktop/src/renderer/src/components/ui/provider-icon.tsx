import { GithubLogo } from "@phosphor-icons/react";
import { cn } from "@pi-desktop/ui";

const PROVIDER_ICON_SIZE = 16;

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg
      width={PROVIDER_ICON_SIZE}
      height={PROVIDER_ICON_SIZE}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}

function AnthropicIcon({ className }: { className?: string }) {
  return (
    <svg
      className={cn("size-4 text-[#d97757]", className)}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M17.304 3.541h-3.672l6.696 16.918H24Zm-10.608 0L0 20.459h3.744l1.37-3.553h7.005l1.369 3.553h3.744L10.536 3.541Zm-.371 10.223L8.616 7.82l2.292 5.945Z" />
    </svg>
  );
}

function OpenAIIcon({ className }: { className?: string }) {
  return (
    <svg
      width={PROVIDER_ICON_SIZE}
      height={PROVIDER_ICON_SIZE}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M22.282 9.821a5.985 5.985 0 0 0-.516-4.91 6.046 6.046 0 0 0-6.51-2.9A6.065 6.065 0 0 0 4.981 4.18a5.985 5.985 0 0 0-3.998 2.9 6.046 6.046 0 0 0 .743 7.097 5.98 5.98 0 0 0 .51 4.911 6.051 6.051 0 0 0 6.515 2.9A5.985 5.985 0 0 0 13.26 24a6.056 6.056 0 0 0 5.772-4.206 5.99 5.99 0 0 0 3.997-2.9 6.056 6.056 0 0 0-.747-7.073zM13.26 22.43a4.476 4.476 0 0 1-2.876-1.04l.141-.081 4.779-2.758a.795.795 0 0 0 .392-.681v-6.737l2.02 1.168a.071.071 0 0 1 .038.052v5.583a4.504 4.504 0 0 1-4.494 4.494zM3.6 18.304a4.47 4.47 0 0 1-.535-3.014l.142.085 4.783 2.759a.771.771 0 0 0 .78 0l5.843-3.369v2.332a.08.08 0 0 1-.033.062L9.74 19.95a4.5 4.5 0 0 1-6.14-1.646zM2.34 7.896a4.485 4.485 0 0 1 2.366-1.973V11.6a.766.766 0 0 0 .388.676l5.815 3.355-2.02 1.168a.076.076 0 0 1-.071 0l-4.83-2.786A4.504 4.504 0 0 1 2.34 7.872zm16.597 3.855l-5.833-3.387L15.119 7.2a.076.076 0 0 1 .071 0l4.83 2.791a4.494 4.494 0 0 1-.676 8.105v-5.678a.79.79 0 0 0-.407-.667zm2.01-3.023l-.141-.085-4.774-2.782a.776.776 0 0 0-.785 0L9.409 9.23V6.897a.066.066 0 0 1 .028-.061l4.83-2.787a4.5 4.5 0 0 1 6.68 4.66zm-12.64 4.135l-2.02-1.164a.08.08 0 0 1-.038-.057V6.075a4.5 4.5 0 0 1 7.375-3.453l-.142.08L8.704 5.46a.795.795 0 0 0-.393.681zm1.097-2.365l2.602-1.5 2.607 1.5v2.999l-2.597 1.5-2.607-1.5z"
        fill="currentColor"
      />
    </svg>
  );
}

function XaiIcon({ className }: { className?: string }) {
  return (
    <svg
      width={PROVIDER_ICON_SIZE}
      height={PROVIDER_ICON_SIZE}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path d="M21.3 2H13.2L2 22h8.1L21.3 2z" fill="currentColor" />
    </svg>
  );
}

function DeepSeekIcon({ className }: { className?: string }) {
  return (
    <svg
      width={PROVIDER_ICON_SIZE}
      height={PROVIDER_ICON_SIZE}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h-2v-2h2v2zm0-4h-2V7h2v6zm4 4h-2v-2h2v2zm0-4h-2V7h2v6z"
        fill="#4D6BFE"
      />
    </svg>
  );
}

function MetaIcon({ className }: { className?: string }) {
  return (
    <svg
      width={PROVIDER_ICON_SIZE}
      height={PROVIDER_ICON_SIZE}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M6.5 7.5C4 7.5 2 11.5 2 15c0 1.5.5 2.5 1.5 2.5 1.2 0 2.3-1.5 3.5-4 0 0 .5-1 1-2 .5 1 1 2 1 2 1.2 2.5 2.3 4 3.5 4s2.3-1.5 3.5-4c0 0 .5-1 1-2 .5 1 1 2 1 2 1.2 2.5 2.3 4 3.5 4 1 0 1.5-1 1.5-2.5 0-3.5-2-7.5-4.5-7.5-1.2 0-2.3 1.5-3.5 4l-1 2-1-2c-1.2-2.5-2.3-4-3.5-4z"
        fill="#0081FB"
      />
    </svg>
  );
}

function DefaultProviderIcon({ className }: { className?: string }) {
  return (
    <svg
      width={PROVIDER_ICON_SIZE}
      height={PROVIDER_ICON_SIZE}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="3"
        y="3"
        width="18"
        height="18"
        rx="4"
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
      />
      <path
        d="M8 12h8M12 8v8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

const PROVIDER_ICONS: Record<string, React.FC<{ className?: string }>> = {
  google: GoogleIcon,
  anthropic: AnthropicIcon,
  openai: OpenAIIcon,
  "openai-codex": OpenAIIcon,
  "google-ai-ultra": GoogleIcon,
  "google-gemini-cli": GoogleIcon,
  "google-vertex": GoogleIcon,
  "github-copilot": GithubLogo,
  xai: XaiIcon,
  "x-ai": XaiIcon,
  deepseek: DeepSeekIcon,
  meta: MetaIcon,
};

export function ProviderIcon({
  providerId,
  className,
}: {
  providerId: string;
  className?: string;
}) {
  const Icon = PROVIDER_ICONS[providerId] ?? DefaultProviderIcon;
  return <Icon className={className} />;
}

const PROVIDER_DISPLAY_NAMES: Record<string, string> = {
  google: "Google",
  anthropic: "Anthropic",
  openai: "OpenAI",
  "openai-codex": "OpenAI (ChatGPT)",
  "github-copilot": "GitHub Copilot",
  openrouter: "OpenRouter",
  "kimi-coding": "Kimi",
  "google-ai-ultra": "Google AI Ultra",
  xai: "xAI",
  "x-ai": "xAI",
  deepseek: "DeepSeek",
  meta: "Meta",
  mistral: "Mistral",
  cohere: "Cohere",
  groq: "Groq",
  together: "Together",
  fireworks: "Fireworks",
  perplexity: "Perplexity",
  ollama: "Ollama",
  lmstudio: "LM Studio",
};

export function getProviderDisplayName(providerId: string): string {
  if (PROVIDER_DISPLAY_NAMES[providerId]) {
    return PROVIDER_DISPLAY_NAMES[providerId];
  }
  return providerId
    .split(/[-_\s]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
