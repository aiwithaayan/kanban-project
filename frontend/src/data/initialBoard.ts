import type { Column } from "@/types/kanban";

export const INITIAL_COLUMNS: Column[] = [
  {
    id: "col-backlog",
    title: "Backlog",
    cards: [
      {
        id: "card-1",
        title: "Audit mobile touch targets",
        details: "Verify drag handles and delete actions meet 44px minimum tap target spacing.",
      },
      {
        id: "card-2",
        title: "Benchmark client bundle",
        details: "Inspect route chunks and confirm initial hydration payload stays lean.",
      },
      {
        id: "card-3",
        title: "Document keyboard controls",
        details: "Add concise instructions for Space and arrow-key card reordering.",
      },
    ],
  },
  {
    id: "col-todo",
    title: "To Do",
    cards: [
      {
        id: "card-4",
        title: "Design empty drop state",
        details: "Show a subtle dashed outline when dragging a card over an empty column.",
      },
      {
        id: "card-5",
        title: "Refine card hierarchy",
        details: "Tune contrast between card title and secondary details on dark surfaces.",
      },
    ],
  },
  {
    id: "col-progress",
    title: "In Progress",
    cards: [
      {
        id: "card-6",
        title: "Build sortable transitions",
        details: "Smooth cross-column drag animations using dnd-kit sensors and DragOverlay.",
      },
      {
        id: "card-7",
        title: "Inline column renaming",
        details: "Commit edits on Enter or blur and revert cleanly when pressing Escape.",
      },
    ],
  },
  {
    id: "col-review",
    title: "In Review",
    cards: [
      {
        id: "card-8",
        title: "Verify Playwright drag suite",
        details: "Validate real pointer drags, card creation, and deletion end to end.",
      },
    ],
  },
  {
    id: "col-done",
    title: "Done",
    cards: [
      {
        id: "card-9",
        title: "Scaffold Next.js workspace",
        details: "Initialize TypeScript, Tailwind CSS v4, and Geist fonts in frontend.",
      },
      {
        id: "card-10",
        title: "Define matte dark palette",
        details: "Apply obsidian canvas, elevated column rails, and crisp hairline borders.",
      },
    ],
  },
];
