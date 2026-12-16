import { Button, cn } from "@pi-desktop/ui";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SignInDialog } from "@/features/sign-in/sign-in-dialog";
import { SignInPromptDialog } from "@/features/sign-in/sign-in-prompt-dialog";
import type { AppDialogsController } from "./use-app-dialogs";

export type AppDialogsProps = Pick<
  AppDialogsController,
  | "confirmRemoveRepositoryName"
  | "copyOAuthPromptUserCode"
  | "cancelOAuthPromptDialog"
  | "initGitRepoName"
  | "isCreateWorktreeOpen"
  | "isInitGitRepoOpen"
  | "isRemoveRepositoryOpen"
  | "newWorktreeBranch"
  | "oauthDialogState"
  | "oauthPromptDialogState"
  | "openOAuthPromptExternal"
  | "removeRepositoryError"
  | "setCreateWorktreeOpen"
  | "setInitGitRepoOpen"
  | "setNewWorktreeBranch"
  | "setOAuthDialogOpen"
  | "setOAuthPromptDialogOpen"
  | "setOAuthPromptInputValue"
  | "setRemoveRepositoryOpen"
  | "skipInitGitRepo"
  | "submitCreateWorktree"
  | "submitInitGitRepo"
  | "submitOAuthDialog"
  | "submitOAuthPromptDialog"
  | "submitRemoveRepository"
  | "worktreeCreateError"
>;

export function AppDialogs({
  cancelOAuthPromptDialog,
  confirmRemoveRepositoryName,
  copyOAuthPromptUserCode,
  initGitRepoName,
  isCreateWorktreeOpen,
  isInitGitRepoOpen,
  isRemoveRepositoryOpen,
  newWorktreeBranch,
  oauthDialogState,
  oauthPromptDialogState,
  openOAuthPromptExternal,
  removeRepositoryError,
  setCreateWorktreeOpen,
  setInitGitRepoOpen,
  setNewWorktreeBranch,
  setOAuthDialogOpen,
  setOAuthPromptDialogOpen,
  setOAuthPromptInputValue,
  setRemoveRepositoryOpen,
  skipInitGitRepo,
  submitCreateWorktree,
  submitInitGitRepo,
  submitOAuthDialog,
  submitOAuthPromptDialog,
  submitRemoveRepository,
  worktreeCreateError,
}: AppDialogsProps) {
  return (
    <>
      <Dialog open={isCreateWorktreeOpen} onOpenChange={setCreateWorktreeOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New worktree</DialogTitle>
            <DialogDescription>
              A separate copy of this repository on its own branch, so threads
              can work side by side.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 bg-[var(--color-bg-secondary)] px-6 py-4">
            <label
              htmlFor="worktree-branch-input"
              className="text-sm text-white/60"
            >
              Branch name
            </label>
            <input
              id="worktree-branch-input"
              data-testid="worktree-branch-input"
              value={newWorktreeBranch}
              onChange={(event) => setNewWorktreeBranch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter") {
                  return;
                }

                event.preventDefault();

                if (
                  newWorktreeBranch.trim() ||
                  event.metaKey ||
                  event.ctrlKey
                ) {
                  void submitCreateWorktree();
                }
              }}
              placeholder="feature/my-task"
              aria-invalid={worktreeCreateError ? true : undefined}
              className={cn(
                "w-full rounded-md border border-white/[0.06] bg-[var(--color-bg-primary)] px-3 py-2 text-sm text-white/80 outline-none",
                "transition-all duration-[var(--duration-fast)]",
                "focus:border-white/[0.12] focus:ring-1 focus:ring-white/[0.06]",
                "placeholder:text-white/60",
                worktreeCreateError && "border-destructive/50",
              )}
            />
            {worktreeCreateError ? (
              <p
                data-testid="worktree-create-error"
                className="text-sm text-destructive"
              >
                {worktreeCreateError}
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setCreateWorktreeOpen(false)}
            >
              Cancel
            </Button>
            <Button type="button" onClick={() => void submitCreateWorktree()}>
              {newWorktreeBranch.trim() ? (
                "Create worktree"
              ) : (
                <span className="flex items-center gap-2">
                  Auto-name{" "}
                  <span className="font-sans text-xs tracking-wide text-[var(--color-bg-secondary)]/50">
                    ⌘↵
                  </span>
                </span>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SignInDialog
        state={oauthDialogState}
        onOpenChange={setOAuthDialogOpen}
        onSubmit={submitOAuthDialog}
      />

      <SignInPromptDialog
        state={oauthPromptDialogState}
        onOpenChange={setOAuthPromptDialogOpen}
        onInputChange={setOAuthPromptInputValue}
        onSubmit={submitOAuthPromptDialog}
        onCancel={cancelOAuthPromptDialog}
        onOpenPage={openOAuthPromptExternal}
        onCopyCode={copyOAuthPromptUserCode}
      />

      <Dialog
        open={isRemoveRepositoryOpen}
        onOpenChange={setRemoveRepositoryOpen}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Remove project from sidebar?</DialogTitle>
            <DialogDescription>
              {confirmRemoveRepositoryName
                ? `This removes ${confirmRemoveRepositoryName} from Pi only. The folder stays on disk.`
                : "This removes the project from Pi only. The folder stays on disk."}
            </DialogDescription>
          </DialogHeader>
          {removeRepositoryError ? (
            <div className="space-y-3 bg-[var(--color-bg-secondary)] px-6 py-4">
              <p className="text-sm text-destructive">
                {removeRepositoryError}
              </p>
            </div>
          ) : null}
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setRemoveRepositoryOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void submitRemoveRepository()}
            >
              Remove Project
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isInitGitRepoOpen} onOpenChange={setInitGitRepoOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Initialize git repository?</DialogTitle>
            <DialogDescription>
              {initGitRepoName
                ? `"${initGitRepoName}" is not a git repository. Initialize one to enable version control?`
                : "This folder is not a git repository. Initialize one to enable version control?"}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => void skipInitGitRepo()}
            >
              Not now
            </Button>
            <Button type="button" onClick={() => void submitInitGitRepo()}>
              Initialize
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
