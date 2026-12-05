import { describe, expect, it } from "vitest";
import { INITIAL_COLUMNS } from "@/data/initialBoard";
import {
  addCard,
  deleteCard,
  findColumnByCardId,
  moveCard,
  renameColumn,
} from "@/lib/boardState";
import type { Column } from "@/types/kanban";

function cloneInitial(): Column[] {
  return INITIAL_COLUMNS.map((col) => ({
    ...col,
    cards: col.cards.map((card) => ({ ...card })),
  }));
}

describe("initialBoard", () => {
  it("provides exactly five fixed columns with valid title/details-only cards", () => {
    expect(INITIAL_COLUMNS).toHaveLength(5);
    for (const column of INITIAL_COLUMNS) {
      expect(column.id).toBeTruthy();
      expect(column.title.trim().length).toBeGreaterThan(0);
      for (const card of column.cards) {
        expect(Object.keys(card).sort()).toEqual(["details", "id", "title"]);
        expect(card.title.trim().length).toBeGreaterThan(0);
      }
    }
  });
});

describe("renameColumn", () => {
  it("renames the matching column and trims whitespace", () => {
    const columns = cloneInitial();
    const updated = renameColumn(columns, "col-backlog", "  Ideas & Intake  ");
    expect(updated).toHaveLength(5);
    expect(updated[0].title).toBe("Ideas & Intake");
    expect(updated[1].title).toBe("To Do");
  });

  it("ignores blank or whitespace-only titles", () => {
    const columns = cloneInitial();
    const updated = renameColumn(columns, "col-backlog", "   ");
    expect(updated).toBe(columns);
    expect(updated[0].title).toBe("Backlog");
  });
});

describe("addCard", () => {
  it("appends a card with trimmed title and details to the target column", () => {
    const columns = cloneInitial();
    const updated = addCard(
      columns,
      "col-todo",
      "  Ship MVP  ",
      "  Verify drag and drop  ",
      () => "card-new"
    );

    const todo = updated.find((col) => col.id === "col-todo");
    expect(todo?.cards).toHaveLength(3);
    expect(todo?.cards.at(-1)).toEqual({
      id: "card-new",
      title: "Ship MVP",
      details: "Verify drag and drop",
    });
  });

  it("allows empty details while rejecting empty titles", () => {
    const columns = cloneInitial();
    const rejected = addCard(columns, "col-todo", "   ", "Some details");
    expect(rejected).toBe(columns);

    const accepted = addCard(
      columns,
      "col-todo",
      "Quick task",
      "",
      () => "card-no-details"
    );
    const todo = accepted.find((col) => col.id === "col-todo");
    expect(todo?.cards.at(-1)).toEqual({
      id: "card-no-details",
      title: "Quick task",
      details: "",
    });
  });
});

describe("deleteCard", () => {
  it("removes only the targeted card from the specified column", () => {
    const columns = cloneInitial();
    const updated = deleteCard(columns, "col-backlog", "card-2");
    const backlog = updated.find((col) => col.id === "col-backlog");
    expect(backlog?.cards.map((c) => c.id)).toEqual(["card-1", "card-3"]);
    expect(updated[1].cards).toHaveLength(2);
  });
});

describe("findColumnByCardId", () => {
  it("returns the column containing the card or undefined", () => {
    const columns = cloneInitial();
    expect(findColumnByCardId(columns, "card-6")?.id).toBe("col-progress");
    expect(findColumnByCardId(columns, "nonexistent")).toBeUndefined();
  });
});

describe("moveCard", () => {
  it("reorders cards within the same column", () => {
    const columns = cloneInitial();
    const updated = moveCard(columns, "card-1", "card-3");
    expect(updated[0].cards.map((c) => c.id)).toEqual([
      "card-2",
      "card-3",
      "card-1",
    ]);
  });

  it("moves a card across columns onto another card", () => {
    const columns = cloneInitial();
    const updated = moveCard(columns, "card-1", "card-4");
    expect(updated[0].cards.map((c) => c.id)).toEqual(["card-2", "card-3"]);
    expect(updated[1].cards.map((c) => c.id)).toEqual([
      "card-1",
      "card-4",
      "card-5",
    ]);
  });

  it("moves a card after the target card when insertAfter is true", () => {
    const columns = cloneInitial();
    const updated = moveCard(columns, "card-1", "card-5", true);
    expect(updated[1].cards.map((c) => c.id)).toEqual([
      "card-4",
      "card-5",
      "card-1",
    ]);
  });

  it("moves a card into an empty column when dropped on the column container", () => {
    const columns = cloneInitial();
    const emptied = deleteCard(columns, "col-review", "card-8");
    const updated = moveCard(emptied, "card-1", "col-review");
    expect(updated[0].cards.map((c) => c.id)).toEqual(["card-2", "card-3"]);
    expect(updated[3].cards.map((c) => c.id)).toEqual(["card-1"]);
  });

  it("returns original columns when active or over id is invalid", () => {
    const columns = cloneInitial();
    expect(moveCard(columns, "card-1", "card-1")).toBe(columns);
    expect(moveCard(columns, "missing", "card-4")).toBe(columns);
    expect(moveCard(columns, "card-1", "missing")).toBe(columns);
  });
});
