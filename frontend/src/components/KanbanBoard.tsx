"use client";

import { useState } from "react";
import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { KanbanCard } from "@/components/KanbanCard";
import { KanbanColumn } from "@/components/KanbanColumn";
import { INITIAL_COLUMNS } from "@/data/initialBoard";
import {
  addCard,
  deleteCard,
  findColumnByCardId,
  moveCard,
  renameColumn,
} from "@/lib/boardState";
import type { Card, Column } from "@/types/kanban";

const COLUMN_ACCENTS = [
  "#888888",
  "#209dd7",
  "#ecad0a",
  "#753991",
  "#10b981",
];

export function KanbanBoard() {
  const [columns, setColumns] = useState<Column[]>(INITIAL_COLUMNS);
  const [activeCard, setActiveCard] = useState<Card | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const totalCards = columns.reduce((sum, col) => sum + col.cards.length, 0);

  function handleRenameColumn(columnId: string, nextTitle: string) {
    setColumns((prev) => renameColumn(prev, columnId, nextTitle));
  }

  function handleAddCard(columnId: string, title: string, details: string) {
    setColumns((prev) => addCard(prev, columnId, title, details));
  }

  function handleDeleteCard(columnId: string, cardId: string) {
    setColumns((prev) => deleteCard(prev, columnId, cardId));
  }

  function handleDragStart(event: DragStartEvent) {
    const activeId = String(event.active.id);
    const col = findColumnByCardId(columns, activeId);
    const card = col?.cards.find((item) => item.id === activeId) ?? null;
    setActiveCard(card);
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) {
      return;
    }

    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId === overId) {
      return;
    }

    setColumns((prev) => {
      const sourceCol = findColumnByCardId(prev, activeId);
      const targetCol = prev.some((col) => col.id === overId)
        ? prev.find((col) => col.id === overId)
        : findColumnByCardId(prev, overId);

      if (!sourceCol || !targetCol || sourceCol.id === targetCol.id) {
        return prev;
      }

      const isBelowOverItem =
        Boolean(over.rect) &&
        Boolean(active.rect.current.translated) &&
        active.rect.current.translated!.top >
          over.rect.top + over.rect.height / 2;

      return moveCard(prev, activeId, overId, isBelowOverItem);
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveCard(null);

    if (!over) {
      return;
    }

    const activeId = String(active.id);
    const overId = String(over.id);

    if (activeId !== overId) {
      setColumns((prev) => moveCard(prev, activeId, overId));
    }
  }

  return (
    <div className="min-h-screen bg-[#09090b] bg-[radial-gradient(ellipse_80%_40%_at_50%_-10%,rgba(32,157,215,0.08),transparent)] flex flex-col">
      <header className="border-b border-zinc-800/80 bg-[#09090b]/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900"
              aria-hidden="true"
            >
              <span className="flex gap-0.5">
                <span className="h-3 w-1 rounded-full bg-[#209dd7]" />
                <span className="h-2.5 w-1 rounded-full bg-[#ecad0a]" />
                <span className="h-3.5 w-1 rounded-full bg-[#753991]" />
              </span>
            </div>
            <div>
              <h1 className="text-sm font-semibold tracking-tight text-zinc-100">
                Kanban Board
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span className="rounded-md border border-zinc-800 bg-zinc-900/80 px-2.5 py-1 tabular-nums">
              {columns.length} columns
            </span>
            <span
              data-testid="total-card-count"
              className="rounded-md border border-zinc-800 bg-zinc-900/80 px-2.5 py-1 tabular-nums"
            >
              {totalCards} {totalCards === 1 ? "card" : "cards"}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-5 sm:px-6">
        <DndContext
          id="kanban-dnd-context"
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setActiveCard(null)}
        >
          <div className="grid grid-flow-col auto-cols-[minmax(250px,1fr)] xl:grid-cols-5 xl:auto-cols-auto gap-3.5 overflow-x-auto pb-4 items-stretch">
            {columns.map((column, index) => (
              <KanbanColumn
                key={column.id}
                column={column}
                accentColor={COLUMN_ACCENTS[index % COLUMN_ACCENTS.length]}
                onRename={handleRenameColumn}
                onAddCard={handleAddCard}
                onDeleteCard={handleDeleteCard}
              />
            ))}
          </div>

          <DragOverlay>
            {activeCard ? (
              <KanbanCard
                card={activeCard}
                onDelete={() => {}}
                isOverlay
              />
            ) : null}
          </DragOverlay>
        </DndContext>
      </main>
    </div>
  );
}
