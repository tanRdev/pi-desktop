// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { Tool } from "./tool";

afterEach(cleanup);

describe("Tool", () => {
  it("names the step in plain words and opens to its raw output", async () => {
    const user = userEvent.setup();
    render(
      <Tool
        toolPart={{
          type: "bash",
          state: "output-available",
          output: { transcript: "\nREADME.md\nsrc" },
        }}
      />,
    );

    const row = screen.getByRole("button", { name: /Ran command/ });
    expect(row).toHaveTextContent("Ran commandREADME.md");

    await user.click(row);
    // The text itself, not the JSON it arrived in.
    expect(screen.getByText(/README\.md\s+src/)).toBeInTheDocument();
    expect(screen.queryByText(/transcript/)).not.toBeInTheDocument();
  });

  it("shows why a step failed", () => {
    render(
      <Tool
        toolPart={{
          type: "edit",
          state: "output-error",
          errorText: "No match",
        }}
        defaultOpen
      />,
    );

    expect(
      screen.getByRole("button", { name: /Edited file failed/ }),
    ).toBeInTheDocument();
    expect(screen.getByText("No match")).toBeInTheDocument();
  });

  it("falls back to the tool's own name", () => {
    render(<Tool toolPart={{ type: "my_tool", state: "input-streaming" }} />);

    expect(screen.getByRole("button", { name: /my_tool/ })).toBeInTheDocument();
  });
});
