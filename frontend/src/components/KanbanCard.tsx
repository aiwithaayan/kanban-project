"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Trash2 } from "lucide-react";
import type { Card } from "@/types/kanban";

interface KanbanCardProps {
  card: Card;
  onDelete: (cardId: string) => void;
  isOverlay?: boolean;
}

export function KanbanCard({
  card,
  onDelete,
  isOverlay = false,
}: KanbanCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: card.id,
    data: { type: "card", card },
    disabled: isOverlay,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  if (isDragging) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        data-testid={`card-placeholder-${card.id}`}
        className="rounded-xl border border-dashed border-zinc-700/80 bg-zinc-900/40 p-3.5 opacity-45"
      >
        <p className="text-sm font-medium text-transparent select-none">
          {card.title}
        </p>
        {card.details ? (
          <p className="mt-1.5 text-xs text-transparent select-none">
            {card.details}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <article
      ref={setNodeRef}
      style={style}
      data-testid={`kanban-card-${card.id}`}
      className={`group relative rounded-xl border bg-[#16161a] transition-colors duration-150 select-none ${
        isOverlay
          ? "border-zinc-600/80 shadow-2xl shadow-black/70 ring-1 ring-white/10 rotate-[1.25deg]"
          : "border-zinc-800/90 hover:border-zinc-700 hover:bg-[#1a1a20]"
      }`}
    >
      <div
        {...attributes}
        {...listeners}
        aria-label={`Drag card ${card.title}`}
        className={`rounded-xl p-3.5 pr-9 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#209dd7] ${
          isOverlay ? "cursor-grabbing" : "cursor-grab active:cursor-grabbing"
        }`}
      >
        <h3 className="text-[13.5px] font-medium leading-snug text-zinc-100 break-words">
          {card.title}
        </h3>

        {card.details ? (
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-400 break-words whitespace-pre-wrap">
            {card.details}
          </p>
        ) : null}
      </div>

      {!isOverlay && (
        <button
          type="button"
          onClick={() => onDelete(card.id)}
          aria-label={`Delete card ${card.title}`}
          className="absolute right-2.5 top-2.5 rounded-md p-1 text-zinc-500 opacity-55 transition-all hover:bg-red-500/15 hover:text-red-400 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-400"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </article>
  );
}
