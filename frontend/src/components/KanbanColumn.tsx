"use client";

import { useState, type KeyboardEvent } from "react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Pencil } from "lucide-react";
import { AddCardForm } from "@/components/AddCardForm";
import { KanbanCard } from "@/components/KanbanCard";
import type { Column } from "@/types/kanban";

interface KanbanColumnProps {
  column: Column;
  accentColor: string;
  onRename: (columnId: string, nextTitle: string) => void;
  onAddCard: (columnId: string, title: string, details: string) => void;
  onDeleteCard: (columnId: string, cardId: string) => void;
}

export function KanbanColumn({
  column,
  accentColor,
  onRename,
  onAddCard,
  onDeleteCard,
}: KanbanColumnProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(column.title);

  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    data: { type: "column", column },
  });

  function startEditing() {
    setDraftTitle(column.title);
    setIsEditing(true);
  }

  function commitRename() {
    onRename(column.id, draftTitle);
    setIsEditing(false);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      commitRename();
    } else if (e.key === "Escape") {
      e.preventDefault();
      setDraftTitle(column.title);
      setIsEditing(false);
    }
  }

  return (
    <section
      data-testid={`kanban-column-${column.id}`}
      aria-label={column.title}
      className={`flex flex-col rounded-2xl border bg-[#111114] transition-colors duration-150 min-h-[520px] ${
        isOver ? "border-[#209dd7]/60 bg-[#13151b]" : "border-zinc-800/80"
      }`}
    >
      <header className="flex items-center justify-between gap-2 border-b border-zinc-800/70 px-3.5 py-3">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: accentColor }}
            aria-hidden="true"
          />
          {isEditing ? (
            <input
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              onBlur={commitRename}
              onKeyDown={handleKeyDown}
              aria-label="Column name"
              autoFocus
              className="w-full min-w-0 rounded-md border border-[#209dd7] bg-zinc-950 px-2 py-0.5 text-sm font-semibold text-zinc-100 focus:outline-none"
            />
          ) : (
            <button
              type="button"
              onClick={startEditing}
              aria-label={`Rename column ${column.title}`}
              className="group flex min-w-0 flex-1 items-center gap-1.5 rounded-md px-1 py-0.5 text-left transition-colors hover:bg-zinc-800/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#209dd7]"
            >
              <span className="truncate text-sm font-semibold tracking-tight text-zinc-100">
                {column.title}
              </span>
              <Pencil
                className="h-3 w-3 shrink-0 text-zinc-500 opacity-0 transition-opacity group-hover:opacity-100"
                aria-hidden="true"
              />
            </button>
          )}
        </div>

        <span
          data-testid={`column-count-${column.id}`}
          className="shrink-0 rounded-full bg-zinc-800/80 px-2 py-0.5 text-[11px] font-medium tabular-nums text-zinc-400"
        >
          {column.cards.length}
        </span>
      </header>

      <div
        ref={setNodeRef}
        data-testid={`column-dropzone-${column.id}`}
        className="flex flex-1 flex-col gap-2.5 p-3"
      >
        <SortableContext
          items={column.cards.map((card) => card.id)}
          strategy={verticalListSortingStrategy}
        >
          {column.cards.map((card) => (
            <KanbanCard
              key={card.id}
              card={card}
              onDelete={(cardId) => onDeleteCard(column.id, cardId)}
            />
          ))}
        </SortableContext>

        {column.cards.length === 0 && (
          <div className="flex flex-1 min-h-[88px] items-center justify-center rounded-xl border border-dashed border-zinc-800/80 px-3 text-center text-xs text-zinc-500">
            Drop a card here
          </div>
        )}
      </div>

      <footer className="border-t border-zinc-800/50 p-2">
        <AddCardForm
          columnTitle={column.title}
          onAdd={(title, details) => onAddCard(column.id, title, details)}
        />
      </footer>
    </section>
  );
}
