// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AppDialogs, type AppDialogsProps } from "./app-dialogs";

function createProps(
  overrides: Partial<AppDialogsProps> = {},
): AppDialogsProps {
  return {
    isCreateWorktreeOpen: false,
    setCreateWorktreeOpen: vi.fn(),
    newWorktreeBranch: "",
    setNewWorktreeBranch: vi.fn(),
    submitCreateWorktree: vi.fn(async () => undefined),
    worktreeCreateError: null,
    oauthDialogState: {
      open: false,
      mode: "providers",
      providers: [],
      requestedProviderId: null,
      isBusy: false,
    },
    setOAuthDialogOpen: vi.fn(),
    submitOAuthDialog: vi.fn(async () => undefined),
    oauthPromptDialogState: {
      open: false,
      request: null,
      inputValue: "",
      isSubmitting: false,
    },
    setOAuthPromptDialogOpen: vi.fn(),
    setOAuthPromptInputValue: vi.fn(),
    submitOAuthPromptDialog: vi.fn(async () => undefined),
    cancelOAuthPromptDialog: vi.fn(async () => undefined),
    openOAuthPromptExternal: vi.fn(async () => undefined),
    copyOAuthPromptUserCode: vi.fn(async () => undefined),
    isRemoveRepositoryOpen: false,
    setRemoveRepositoryOpen: vi.fn(),
    confirmRemoveRepositoryName: null,
    removeRepositoryError: null,
    submitRemoveRepository: vi.fn(async () => undefined),
    isInitGitRepoOpen: false,
    setInitGitRepoOpen: vi.fn(),
    initGitRepoName: null,
    submitInitGitRepo: vi.fn(async () => undefined),
    skipInitGitRepo: vi.fn(async () => undefined),
    ...overrides,
  };
}

describe("AppDialogs", () => {
  it("submits create worktree when Enter is pressed with a branch", () => {
    const props = createProps({
      isCreateWorktreeOpen: true,
      newWorktreeBranch: "feature/refactor-shell",
    });

    render(<AppDialogs {...props} />);

    expect(screen.getByRole("heading", { name: "New worktree" })).toBeTruthy();
    expect(
      screen.getByText(/A separate copy of this repository/i),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Create worktree" }),
    ).toBeTruthy();

    fireEvent.keyDown(screen.getByTestId("worktree-branch-input"), {
      key: "Enter",
    });

    expect(props.submitCreateWorktree).toHaveBeenCalledTimes(1);
  });

  it("shows user-visible worktree create errors", () => {
    render(
      <AppDialogs
        {...createProps({
          isCreateWorktreeOpen: true,
          worktreeCreateError: "Branch name has invalid characters.",
        })}
      />,
    );

    expect(screen.getByTestId("worktree-create-error").textContent).toBe(
      "Branch name has invalid characters.",
    );
  });

  it("offers sign-in or sign-out per account", () => {
    const props = createProps({
      oauthDialogState: {
        open: true,
        mode: "providers",
        providers: [
          {
            id: "github-copilot",
            name: "GitHub Copilot",
            isAuthenticated: false,
          },
          {
            id: "anthropic",
            name: "Anthropic (Claude Pro/Max)",
            isAuthenticated: true,
          },
        ],
        requestedProviderId: null,
        isBusy: false,
      },
    });

    render(<AppDialogs {...props} />);

    fireEvent.click(screen.getByRole("button", { name: "Sign out of Claude" }));
    expect(props.submitOAuthDialog).toHaveBeenLastCalledWith(
      "anthropic",
      "logout",
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Sign in with GitHub Copilot" }),
    );
    expect(props.submitOAuthDialog).toHaveBeenLastCalledWith(
      "github-copilot",
      "login",
    );
  });

  function renderPrompt(
    request: Partial<
      NonNullable<AppDialogsProps["oauthPromptDialogState"]["request"]>
    >,
  ) {
    const props = createProps({
      oauthPromptDialogState: {
        open: true,
        request: {
          requestId: "req-1",
          providerId: "github-copilot",
          message: "Finish signing in.",
          ...request,
        },
        inputValue: "pasted",
        isSubmitting: false,
      },
    });
    render(<AppDialogs {...props} />);
    return props;
  }

  it("shows the code to enter, then copies it and opens the page in one click", async () => {
    const props = renderPrompt({
      verificationUri: "https://example.com/verify",
      userCode: "ABCD-EFGH",
    });

    expect(screen.getByTestId("oauth-prompt-user-code").textContent).toBe(
      "ABCD-EFGH",
    );
    // The provider reports back by itself, so there is nothing to paste.
    expect(screen.queryByTestId("oauth-prompt-input")).toBeNull();

    fireEvent.click(screen.getByTestId("oauth-prompt-open-url"));
    await vi.waitFor(() =>
      expect(props.openOAuthPromptExternal).toHaveBeenCalledTimes(1),
    );
    expect(props.copyOAuthPromptUserCode).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId("oauth-prompt-cancel"));
    expect(props.cancelOAuthPromptDialog).toHaveBeenCalledTimes(1);
  });

  it("submits a pasted code", () => {
    const props = renderPrompt({ authUrl: "https://example.com/start" });

    fireEvent.click(screen.getByTestId("oauth-prompt-submit"));
    expect(props.submitOAuthPromptDialog).toHaveBeenCalledTimes(1);
  });

  it("offers choices as buttons", () => {
    const props = renderPrompt({
      options: [
        { id: "browser", label: "Browser login" },
        { id: "device", label: "Device code" },
      ],
    });

    fireEvent.click(screen.getByRole("button", { name: "Device code" }));
    expect(props.submitOAuthPromptDialog).toHaveBeenCalledWith("device");
  });
});
