import type { Card, Column } from "@/types/kanban";
import { supabase } from "@/lib/supabase";

type BoardRow = { id: string };
type ColumnRow = { id: string; title: string; position: number };
type CardRow = {
  id: string;
  column_id: string;
  title: string;
  details: string;
  position: number;
};

function requireSupabase() {
  if (!supabase) {
    throw new Error("Supabase is not configured. Check frontend/.env.local.");
  }
  return supabase;
}

function makeStarterColumns(columns: Column[]): Column[] {
  return columns.map((column) => ({
    ...column,
    id: crypto.randomUUID(),
    cards: column.cards.map((card) => ({ ...card, id: crypto.randomUUID() })),
  }));
}

export async function loadOrCreateBoard(
  userId: string,
  starterColumns: Column[]
): Promise<{ boardId: string; columns: Column[] }> {
  const client = requireSupabase();
  const { data: board, error: boardError } = await client
    .from("boards")
    .select("id")
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle<BoardRow>();

  if (boardError) throw boardError;

  let boardId = board?.id;
  if (!boardId) {
    const { data, error } = await client.rpc("save_board_state", {
      p_board_id: null,
      p_columns: makeStarterColumns(starterColumns),
    });
    if (error) throw error;
    boardId = data as string;
  }

  const { data: columnRows, error: columnsError } = await client
    .from("columns")
    .select("id, title, position")
    .eq("board_id", boardId)
    .order("position", { ascending: true });
  if (columnsError) throw columnsError;

  const columnIds = (columnRows ?? []).map((column) => column.id);
  let cardRows: CardRow[] = [];
  if (columnIds.length > 0) {
    const { data, error } = await client
      .from("cards")
      .select("id, column_id, title, details, position")
      .in("column_id", columnIds)
      .order("position", { ascending: true });
    if (error) throw error;
    cardRows = (data ?? []) as CardRow[];
  }

  const cardsByColumn = new Map<string, Card[]>();
  for (const card of cardRows) {
    const cards = cardsByColumn.get(card.column_id) ?? [];
    cards.push({ id: card.id, title: card.title, details: card.details });
    cardsByColumn.set(card.column_id, cards);
  }

  return {
    boardId,
    columns: ((columnRows ?? []) as ColumnRow[]).map((column) => ({
      id: column.id,
      title: column.title,
      cards: cardsByColumn.get(column.id) ?? [],
    })),
  };
}

export async function saveBoardState(boardId: string, columns: Column[]) {
  const { error } = await requireSupabase().rpc("save_board_state", {
    p_board_id: boardId,
    p_columns: columns,
  });
  if (error) throw error;
}
