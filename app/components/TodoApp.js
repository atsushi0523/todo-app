"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  createId,
  getServerSnapshot,
  getSnapshot,
  setTasks,
  subscribe,
} from "@/lib/todoStore";

const UNDO_SECONDS = 6;

// 未完了を上（新しい順）、完了済みを下（完了した順に新しいものが上）に並べる
function sortTasks(tasks) {
  const active = tasks
    .filter((t) => !t.done)
    .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
  const done = tasks
    .filter((t) => t.done)
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
  return [...active, ...done];
}

export default function TodoApp() {
  const tasks = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [deleted, setDeleted] = useState(null);
  const inputRef = useRef(null);
  const undoTimer = useRef(null);

  useEffect(() => () => clearTimeout(undoTimer.current), []);

  function handleSubmit(event) {
    event.preventDefault();
    const value = text.trim();
    if (!value) {
      setError("やることを入力してください");
      inputRef.current?.focus();
      return;
    }
    setTasks((prev) => [
      ...prev,
      { id: createId(), text: value, done: false, createdAt: Date.now() },
    ]);
    setText("");
    setError("");
    inputRef.current?.focus();
  }

  function toggleTask(id) {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? { ...t, done: !t.done, completedAt: t.done ? undefined : Date.now() }
          : t,
      ),
    );
  }

  function deleteTask(task) {
    setTasks((prev) => prev.filter((t) => t.id !== task.id));
    setDeleted(task);
    clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setDeleted(null), UNDO_SECONDS * 1000);
  }

  function undoDelete() {
    if (!deleted) return;
    const task = deleted;
    // 並び順は作成日時・完了日時から決まるので、戻せば元の位置に表示される
    setTasks((prev) =>
      prev.some((t) => t.id === task.id) ? prev : [...prev, task],
    );
    setDeleted(null);
    clearTimeout(undoTimer.current);
  }

  const loading = tasks === null;
  const sorted = loading ? [] : sortTasks(tasks);
  const remaining = sorted.filter((t) => !t.done).length;
  const completed = sorted.length - remaining;

  return (
    <main className="mx-auto w-full max-w-xl px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold sm:text-3xl">やることリスト</h1>

      <form onSubmit={handleSubmit} noValidate className="mt-6">
        <label htmlFor="new-task" className="sr-only">
          やること
        </label>
        <div className="flex gap-2">
          <input
            id="new-task"
            ref={inputRef}
            type="text"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError("");
            }}
            placeholder="やることを入力（例：牛乳を買う）"
            maxLength={200}
            autoComplete="off"
            enterKeyHint="done"
            aria-invalid={error ? "true" : "false"}
            aria-describedby={error ? "new-task-error" : undefined}
            className="min-h-12 min-w-0 flex-1 rounded-lg border-2 border-slate-300 bg-white px-3 text-base text-slate-900 placeholder:text-slate-500 focus:border-blue-600 focus:outline-none aria-invalid:border-red-600 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-400 dark:aria-invalid:border-red-400"
          />
          <button
            type="submit"
            className="inline-flex min-h-12 min-w-16 items-center justify-center gap-1 rounded-lg bg-blue-700 px-4 text-base font-bold text-white hover:bg-blue-800 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-500 active:scale-95"
          >
            <PlusIcon />
            追加
          </button>
        </div>
        {error && (
          <p
            id="new-task-error"
            role="alert"
            className="mt-2 flex items-center gap-1 text-base font-medium text-red-700 dark:text-red-300"
          >
            <WarningIcon />
            {error}
          </p>
        )}
      </form>

      {loading ? (
        <p className="mt-8 text-base text-slate-600 dark:text-slate-400" aria-busy="true">
          読み込み中…
        </p>
      ) : (
        <section aria-label="タスク一覧" className="mt-8">
          {sorted.length > 0 && (
            <p className="mb-3 text-base text-slate-700 dark:text-slate-300" aria-live="polite">
              残り <strong className="text-lg">{remaining}</strong> 件
              {completed > 0 && <>　/　完了 {completed} 件</>}
            </p>
          )}

          {sorted.length === 0 ? (
            <p className="rounded-lg border-2 border-dashed border-slate-300 px-4 py-10 text-center text-base text-slate-600 dark:border-slate-700 dark:text-slate-400">
              まだタスクがありません。
              <br />
              上の欄から追加しましょう。
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {sorted.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  onToggle={() => toggleTask(task.id)}
                  onDelete={() => deleteTask(task)}
                />
              ))}
            </ul>
          )}

          {sorted.length > 0 && remaining === 0 && (
            <p className="mt-4 flex items-center justify-center gap-1 text-base font-medium text-green-800 dark:text-green-300">
              <CheckIcon />
              すべて完了しました！
            </p>
          )}
        </section>
      )}

      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-4 flex justify-center px-4"
      >
        {deleted && (
          <div
            key={deleted.id}
            className="toast-in pointer-events-auto flex w-full max-w-xl items-center justify-between gap-3 rounded-lg bg-slate-800 py-2 pr-2 pl-4 text-base text-white shadow-lg dark:bg-slate-100 dark:text-slate-900"
          >
            <span className="min-w-0 truncate">
              「{deleted.text}」を削除しました
            </span>
            <button
              type="button"
              onClick={undoDelete}
              className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-md px-3 font-bold text-sky-300 underline-offset-2 hover:underline focus-visible:outline-3 focus-visible:outline-sky-300 dark:text-blue-800 dark:focus-visible:outline-blue-800"
            >
              <UndoIcon />
              元に戻す
            </button>
          </div>
        )}
      </div>
    </main>
  );
}

function TaskItem({ task, onToggle, onDelete }) {
  const checkboxId = `task-${task.id}`;
  return (
    <li
      className={`task-in flex items-center gap-2 rounded-lg border-2 py-1 pr-1 pl-1 ${
        task.done
          ? "border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900/50"
          : "border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900"
      }`}
    >
      <label
        htmlFor={checkboxId}
        className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 px-2"
      >
        <input
          id={checkboxId}
          type="checkbox"
          checked={task.done}
          onChange={onToggle}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className="flex size-7 shrink-0 items-center justify-center rounded-md border-2 border-slate-500 text-white peer-checked:border-green-700 peer-checked:bg-green-700 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-500 dark:border-slate-400 dark:peer-checked:border-green-600 dark:peer-checked:bg-green-600"
        >
          {task.done && <CheckIcon />}
        </span>
        <span
          className={`min-w-0 py-2 text-base break-words ${
            task.done
              ? "text-slate-600 line-through dark:text-slate-400"
              : "text-slate-900 dark:text-slate-100"
          }`}
        >
          {task.done && <span className="sr-only">完了：</span>}
          {task.text}
        </span>
      </label>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`「${task.text}」を削除`}
        className="ml-2 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1 rounded-md border-2 border-transparent px-2 text-base font-medium text-red-700 hover:border-red-200 hover:bg-red-50 focus-visible:outline-3 focus-visible:outline-blue-500 active:scale-95 dark:text-red-300 dark:hover:border-red-900 dark:hover:bg-red-950"
      >
        <TrashIcon />
        <span aria-hidden="true">削除</span>
      </button>
    </li>
  );
}

function Icon({ children }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      {children}
    </svg>
  );
}

function PlusIcon() {
  return (
    <Icon>
      <path d="M12 5v14M5 12h14" />
    </Icon>
  );
}

function CheckIcon() {
  return (
    <Icon>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </Icon>
  );
}

function TrashIcon() {
  return (
    <Icon>
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
    </Icon>
  );
}

function WarningIcon() {
  return (
    <Icon>
      <path d="M12 3L2 20h20L12 3zM12 10v4M12 17.5v.01" />
    </Icon>
  );
}

function UndoIcon() {
  return (
    <Icon>
      <path d="M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </Icon>
  );
}
