import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { KanbanBoard } from "@/components/KanbanBoard";

describe("KanbanBoard", () => {
  it("renders five fixed columns and initial dummy cards", () => {
    render(<KanbanBoard />);

    expect(screen.getByText("Kanban Board")).toBeInTheDocument();
    expect(screen.getByText("5 columns")).toBeInTheDocument();
    expect(screen.getByTestId("total-card-count")).toHaveTextContent("10 cards");

    expect(screen.getByLabelText("Backlog")).toBeInTheDocument();
    expect(screen.getByLabelText("To Do")).toBeInTheDocument();
    expect(screen.getByLabelText("In Progress")).toBeInTheDocument();
    expect(screen.getByLabelText("In Review")).toBeInTheDocument();
    expect(screen.getByLabelText("Done")).toBeInTheDocument();

    expect(screen.getByText("Audit mobile touch targets")).toBeInTheDocument();
  });

  it("allows renaming a column inline and reverting on Escape", async () => {
    const user = userEvent.setup();
    render(<KanbanBoard />);

    await user.click(screen.getByRole("button", { name: "Rename column Backlog" }));
    const input = screen.getByLabelText("Column name");
    await user.clear(input);
    await user.type(input, "Triage{Enter}");

    expect(screen.getByRole("button", { name: "Rename column Triage" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Rename column Triage" }));
    const secondInput = screen.getByLabelText("Column name");
    await user.clear(secondInput);
    await user.type(secondInput, "Discarded{Escape}");

    expect(screen.getByRole("button", { name: "Rename column Triage" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Rename column Discarded" })).not.toBeInTheDocument();
  });

  it("adds a new card with title and details to a column", async () => {
    const user = userEvent.setup();
    render(<KanbanBoard />);

    const reviewColumn = screen.getByTestId("kanban-column-col-review");
    await user.click(within(reviewColumn).getByRole("button", { name: "Add card to In Review" }));

    await user.type(within(reviewColumn).getByLabelText("Card title"), "Run accessibility check");
    await user.type(within(reviewColumn).getByLabelText("Card details"), "Verify focus ring visibility");
    await user.click(within(reviewColumn).getByRole("button", { name: "Save card" }));

    expect(within(reviewColumn).getByText("Run accessibility check")).toBeInTheDocument();
    expect(within(reviewColumn).getByText("Verify focus ring visibility")).toBeInTheDocument();
    expect(screen.getByTestId("column-count-col-review")).toHaveTextContent("2");
    expect(screen.getByTestId("total-card-count")).toHaveTextContent("11 cards");
  });

  it("deletes a card from a column and displays empty drop placeholder", async () => {
    const user = userEvent.setup();
    render(<KanbanBoard />);

    const reviewColumn = screen.getByTestId("kanban-column-col-review");
    await user.click(
      within(reviewColumn).getByRole("button", {
        name: "Delete card Verify Playwright drag suite",
      })
    );

    expect(
      within(reviewColumn).queryByText("Verify Playwright drag suite")
    ).not.toBeInTheDocument();
    expect(within(reviewColumn).getByText("Drop a card here")).toBeInTheDocument();
    expect(screen.getByTestId("column-count-col-review")).toHaveTextContent("0");
    expect(screen.getByTestId("total-card-count")).toHaveTextContent("9 cards");
  });
});
