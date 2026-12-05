import { arrayMove } from "@dnd-kit/sortable";
import type { Card, Column } from "@/types/kanban";

export function renameColumn(
  columns: Column[],
  columnId: string,
  nextTitle: string
): Column[] {
  const trimmed = nextTitle.trim();
  if (!trimmed) {
    return columns;
  }

  return columns.map((column) =>
    column.id === columnId ? { ...column, title: trimmed } : column
  );
}

export function addCard(
  columns: Column[],
  columnId: string,
  title: string,
  details: string,
  createId: () => string = () => crypto.randomUUID()
): Column[] {
  const trimmedTitle = title.trim();
  if (!trimmedTitle) {
    return columns;
  }

  const newCard: Card = {
    id: createId(),
    title: trimmedTitle,
    details: details.trim(),
  };

  return columns.map((column) =>
    column.id === columnId
      ? { ...column, cards: [...column.cards, newCard] }
      : column
  );
}

export function deleteCard(
  columns: Column[],
  columnId: string,
  cardId: string
): Column[] {
  return columns.map((column) =>
    column.id === columnId
      ? { ...column, cards: column.cards.filter((card) => card.id !== cardId) }
      : column
  );
}

export function findColumnByCardId(
  columns: Column[],
  cardId: string
): Column | undefined {
  return columns.find((column) =>
    column.cards.some((card) => card.id === cardId)
  );
}

export function moveCard(
  columns: Column[],
  activeCardId: string,
  overId: string,
  insertAfter = false
): Column[] {
  if (activeCardId === overId) {
    return columns;
  }

  const sourceColIndex = columns.findIndex((col) =>
    col.cards.some((card) => card.id === activeCardId)
  );
  if (sourceColIndex === -1) {
    return columns;
  }

  const overColIndexDirect = columns.findIndex((col) => col.id === overId);
  const targetColIndex =
    overColIndexDirect !== -1
      ? overColIndexDirect
      : columns.findIndex((col) => col.cards.some((card) => card.id === overId));

  if (targetColIndex === -1) {
    return columns;
  }

  const sourceColumn = columns[sourceColIndex];
  const activeCardIndex = sourceColumn.cards.findIndex(
    (card) => card.id === activeCardId
  );

  if (sourceColIndex === targetColIndex) {
    const targetIndex =
      overColIndexDirect !== -1
        ? sourceColumn.cards.length - 1
        : sourceColumn.cards.findIndex((card) => card.id === overId);

    if (targetIndex === -1 || targetIndex === activeCardIndex) {
      return columns;
    }

    const reordered = arrayMove(sourceColumn.cards, activeCardIndex, targetIndex);
    return columns.map((col, index) =>
      index === sourceColIndex ? { ...col, cards: reordered } : col
    );
  }

  const movingCard = sourceColumn.cards[activeCardIndex];
  const targetColumn = columns[targetColIndex];
  const nextSourceCards = sourceColumn.cards.filter(
    (card) => card.id !== activeCardId
  );

  let insertIndex: number;
  if (overColIndexDirect !== -1) {
    insertIndex = targetColumn.cards.length;
  } else {
    const overCardIndex = targetColumn.cards.findIndex(
      (card) => card.id === overId
    );
    insertIndex =
      overCardIndex === -1
        ? targetColumn.cards.length
        : overCardIndex + (insertAfter ? 1 : 0);
  }

  const nextTargetCards = [...targetColumn.cards];
  nextTargetCards.splice(insertIndex, 0, movingCard);

  return columns.map((col, index) => {
    if (index === sourceColIndex) {
      return { ...col, cards: nextSourceCards };
    }
    if (index === targetColIndex) {
      return { ...col, cards: nextTargetCards };
    }
    return col;
  });
}
