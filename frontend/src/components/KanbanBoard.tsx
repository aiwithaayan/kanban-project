"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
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
import type { Session } from "@supabase/supabase-js";
import { KanbanCard } from "@/components/KanbanCard";
import { KanbanColumn } from "@/components/KanbanColumn";
import { INITIAL_COLUMNS } from "@/data/initialBoard";
import { loadOrCreateBoard, saveBoardState } from "@/lib/boardRepository";
import { supabase } from "@/lib/supabase";
import {
  addCard,
  deleteCard,
  findColumnByCardId,
  moveCard,
  renameColumn,
} from "@/lib/boardState";
import type { Card, Column } from "@/types/kanban";

const COLUMN_ACCENTS = ["#888888", "#209dd7", "#ecad0a", "#753991", "#10b981"];

export function KanbanBoard() {
  const [session, setSession] = useState<Session | null>(null);
  const [checkingSession, setCheckingSession] = useState(Boolean(supabase));

  useEffect(() => {
    if (!supabase) {
      return;
    }

    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) console.error("Could not read the Supabase session:", error);
      setSession(data.session);
      setCheckingSession(false);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setCheckingSession(false);
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  if (!supabase) {
    return (
      <StatusScreen message="Supabase is not configured. Check frontend/.env.local and restart the development server." />
    );
  }

  if (checkingSession) return <StatusScreen message="Checking your session…" />;
  if (!session) return <AuthScreen />;

  return <SignedInBoard key={session.user.id} session={session} />;
}

function StatusScreen({ message }: { message: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-5">
      <p className="max-w-lg rounded-xl border border-zinc-800 bg-zinc-900 p-5 text-sm text-zinc-300">
        {message}
      </p>
    </main>
  );
}

function AuthScreen() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError("");
    setMessage("");

    try {
      if (isSignUp) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          setMessage("Check your email for a confirmation link, then come back here to sign in.");
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not complete sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950/90 p-7 shadow-2xl shadow-black/30">
        <div className="mb-7 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900" aria-hidden="true">
            <span className="flex gap-0.5">
              <span className="h-3 w-1 rounded-full bg-[#209dd7]" />
              <span className="h-2.5 w-1 rounded-full bg-[#ecad0a]" />
              <span className="h-3.5 w-1 rounded-full bg-[#753991]" />
            </span>
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight">Kanban Board</h1>
            <p className="text-sm text-zinc-500">Sign in to open your private board</p>
          </div>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <label className="block text-sm text-zinc-300">
            Email
            <input
              className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-zinc-100 outline-none transition focus:border-sky-600"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label className="block text-sm text-zinc-300">
            Password
            <input
              className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-zinc-100 outline-none transition focus:border-sky-600"
              type="password"
              autoComplete={isSignUp ? "new-password" : "current-password"}
              minLength={6}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>

          {error && <p role="alert" className="rounded-lg border border-red-900/70 bg-red-950/40 p-3 text-sm text-red-300">{error}</p>}
          {message && <p role="status" className="rounded-lg border border-emerald-900/70 bg-emerald-950/30 p-3 text-sm text-emerald-300">{message}</p>}

          <button
            className="w-full rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-sky-500 disabled:cursor-wait disabled:opacity-60"
            type="submit"
            disabled={busy}
          >
            {busy ? "Please wait…" : isSignUp ? "Create account" : "Sign in"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-zinc-500">
          {isSignUp ? "Already have an account?" : "New here?"}{" "}
          <button
            type="button"
            className="font-medium text-sky-400 hover:text-sky-300"
            onClick={() => {
              setIsSignUp((value) => !value);
              setMessage("");
              setError("");
            }}
          >
            {isSignUp ? "Sign in" : "Create an account"}
          </button>
        </p>
      </section>
    </main>
  );
}

function SignedInBoard({ session }: { session: Session }) {
  const [columns, setColumns] = useState<Column[]>([]);
  const columnsRef = useRef<Column[]>([]);
  const [boardId, setBoardId] = useState<string | null>(null);
  const [activeCard, setActiveCard] = useState<Card | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "error">("saved");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let active = true;
    loadOrCreateBoard(session.user.id, INITIAL_COLUMNS)
      .then((board) => {
        if (!active) return;
        columnsRef.current = board.columns;
        setColumns(board.columns);
        setBoardId(board.boardId);
        setLoading(false);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setLoadError(caught instanceof Error ? caught.message : "Could not load your board.");
        setLoading(false);
      });

    return () => {
      active = false;
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [session.user.id]);

  function updateColumns(update: (current: Column[]) => Column[]) {
    const next = update(columnsRef.current);
    if (next === columnsRef.current) return;
    columnsRef.current = next;
    setColumns(next);
    if (!boardId) return;

    setSaveStatus("saving");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveBoardState(boardId, next)
        .then(() => setSaveStatus("saved"))
        .catch((caught: unknown) => {
          console.error("Could not save the Kanban board:", caught);
          setSaveStatus("error");
        });
    }, 450);
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  if (loading) return <StatusScreen message="Loading your board…" />;

  if (loadError) {
    return (
      <main className="flex min-h-screen items-center justify-center px-5">
        <section className="max-w-xl rounded-xl border border-zinc-800 bg-zinc-900 p-5">
          <h1 className="font-semibold">Database setup needed</h1>
          <p className="mt-2 text-sm text-zinc-400">Run database/schema.sql in your Supabase project’s SQL Editor, then refresh this page.</p>
          <p className="mt-3 break-words text-xs text-red-300">{loadError}</p>
        </section>
      </main>
    );
  }

  const totalCards = columns.reduce((sum, column) => sum + column.cards.length, 0);

  function handleDragStart(event: DragStartEvent) {
    const activeId = String(event.active.id);
    const column = findColumnByCardId(columnsRef.current, activeId);
    setActiveCard(column?.cards.find((card) => card.id === activeId) ?? null);
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;
    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId === overId) return;

    updateColumns((current) => {
      const sourceColumn = findColumnByCardId(current, activeId);
      const targetColumn = current.find((column) => column.id === overId) ?? findColumnByCardId(current, overId);
      if (!sourceColumn || !targetColumn || sourceColumn.id === targetColumn.id) return current;

      const isBelowOverItem = Boolean(over.rect) && Boolean(active.rect.current.translated) &&
        active.rect.current.translated!.top > over.rect.top + over.rect.height / 2;
      return moveCard(current, activeId, overId, isBelowOverItem);
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveCard(null);
    if (!event.over) return;
    const activeId = String(event.active.id);
    const overId = String(event.over.id);
    if (activeId !== overId) updateColumns((current) => moveCard(current, activeId, overId));
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#09090b] bg-[radial-gradient(ellipse_80%_40%_at_50%_-10%,rgba(32,157,215,0.08),transparent)]">
      <header className="border-b border-zinc-800/80 bg-[#09090b]/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900" aria-hidden="true">
              <span className="flex gap-0.5"><span className="h-3 w-1 rounded-full bg-[#209dd7]" /><span className="h-2.5 w-1 rounded-full bg-[#ecad0a]" /><span className="h-3.5 w-1 rounded-full bg-[#753991]" /></span>
            </div>
            <div>
              <h1 className="text-sm font-semibold tracking-tight text-zinc-100">Kanban Board</h1>
              <p className="text-[11px] text-zinc-500" aria-live="polite">
                {saveStatus === "saving" ? "Saving…" : saveStatus === "error" ? "Could not save" : `Signed in as ${session.user.email ?? "user"}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span className="hidden rounded-md border border-zinc-800 bg-zinc-900/80 px-2.5 py-1 sm:inline">{columns.length} columns</span>
            <span data-testid="total-card-count" className="rounded-md border border-zinc-800 bg-zinc-900/80 px-2.5 py-1 tabular-nums">{totalCards} {totalCards === 1 ? "card" : "cards"}</span>
            <button
              type="button"
              className="rounded-md border border-zinc-800 bg-zinc-900/80 px-2.5 py-1 text-zinc-300 hover:bg-zinc-800"
              onClick={() => void supabase?.auth.signOut()}
            >
              Sign out
            </button>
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
          <div className="grid grid-flow-col auto-cols-[minmax(250px,1fr)] items-stretch gap-3.5 overflow-x-auto pb-4 xl:auto-cols-auto xl:grid-cols-5">
            {columns.map((column, index) => (
              <KanbanColumn
                key={column.id}
                column={column}
                accentColor={COLUMN_ACCENTS[index % COLUMN_ACCENTS.length]}
                onRename={(columnId, title) => updateColumns((current) => renameColumn(current, columnId, title))}
                onAddCard={(columnId, title, details) => updateColumns((current) => addCard(current, columnId, title, details))}
                onDeleteCard={(columnId, cardId) => updateColumns((current) => deleteCard(current, columnId, cardId))}
              />
            ))}
          </div>

          <DragOverlay>
            {activeCard ? <KanbanCard card={activeCard} onDelete={() => {}} isOverlay /> : null}
          </DragOverlay>
        </DndContext>
      </main>
    </div>
  );
}
