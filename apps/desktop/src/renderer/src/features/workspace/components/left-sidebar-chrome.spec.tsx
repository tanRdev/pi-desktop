// @vitest-environment jsdom
import { TooltipProvider } from "@pi-desktop/ui";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  LeftSidebarActions,
  LeftSidebarAddWorkspaceButton,
  LeftSidebarTabs,
} from "./left-sidebar-chrome";

describe("LeftSidebarTabs", () => {
  it("renders the sidebar tab strip and switches tabs", async () => {
    const user = userEvent.setup();
    const onSelectTab = vi.fn();

    render(
      <LeftSidebarTabs activeTab="workspaces" onSelectTab={onSelectTab} />,
    );

    expect(
      screen.getByRole("tablist", { name: "Sidebar tabs" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("sidebar-tab-workspaces")).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByTestId("sidebar-tab-git")).toHaveAttribute(
      "aria-selected",
      "false",
    );
    expect(screen.getByTestId("sidebar-tab-files")).toHaveAttribute(
      "aria-selected",
      "false",
    );

    await user.click(screen.getByRole("tab", { name: "Git" }));

    expect(onSelectTab).toHaveBeenCalledWith("git");
  });
});

describe("LeftSidebarActions", () => {
  it("starts a thread and opens thread search", async () => {
    const user = userEvent.setup();
    const onNewThread = vi.fn();
    const onSearch = vi.fn();
    window.addEventListener("pi:thread-search:open", onSearch, { once: true });

    const view = render(<LeftSidebarActions onNewThread={onNewThread} />);
    await user.click(screen.getByRole("button", { name: "New thread" }));
    await user.click(screen.getByRole("button", { name: "Search threads" }));

    expect(onNewThread).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenCalledTimes(1);

    view.rerender(<LeftSidebarActions />);
    expect(screen.getByRole("button", { name: "New thread" })).toBeDisabled();
  });
});

describe("LeftSidebarAddWorkspaceButton", () => {
  it("forwards clicks", async () => {
    const user = userEvent.setup();
    const onAddWorkspace = vi.fn();

    render(
      <TooltipProvider>
        <LeftSidebarAddWorkspaceButton onAddWorkspace={onAddWorkspace} />
      </TooltipProvider>,
    );

    const button = screen.getByRole("button", { name: "Add repository" });

    await user.click(button);

    expect(onAddWorkspace).toHaveBeenCalledTimes(1);
  });
});
