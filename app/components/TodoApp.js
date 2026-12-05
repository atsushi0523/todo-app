"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  createId,
  getServerSnapshot,
  getSnapshot,
  setTasks,
  subscribe,
} from "@/lib/todoStore";
import { formatDue, isOverdue, sortActive, sortDone } from "@/lib/due";
import { useNow } from "@/lib/clock";
import TaskDialog from "./TaskDialog";
import {
  CalendarIcon,
  CheckIcon,
  ChevronIcon,
  PlusIcon,
  TrashIcon,
  UndoIcon,
  WarningIcon,
} from "./Icons";

const TOAST_SECONDS = 6;
const TABS = [
  { id: "active", label: "やること" },
  { id: "done", label: "完了" },
];

export default function TodoApp() {
  const tasks = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const now = useNow();
  const [tab, setTab] = useState("active");
  // null = 閉じている / { task: null } = 追加 / { task } = 編集
  const [editor, setEditor] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const tabRefs = useRef({});

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  function showToast(message, undo) {
    clearTimeout(toastTimer.current);
    setToast({ id: createId(), message, undo });
    toastTimer.current = setTimeout(() => setToast(null), TOAST_SECONDS * 1000);
  }

  function runUndo() {
    toast?.undo();
    clearTimeout(toastTimer.current);
    setToast(null);
  }

  function saveTask(values) {
    if (editor?.task) {
      const id = editor.task.id;
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...values } : t)));
    } else {
      setTasks((prev) => [
        ...prev,
        { id: createId(), ...values, done: false, createdAt: Date.now() },
      ]);
      setTab("active"); // 追加したタスクが見えるように
    }
    setEditor(null);
  }

  function setDone(id, done) {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, done, completedAt: done ? Date.now() : undefined } : t,
      ),
    );
  }

  function toggleTask(task) {
    const done = !task.done;
    setDone(task.id, done);
    showToast(
      done ? `「${task.text}」を完了にしました` : `「${task.text}」をやることに戻しました`,
      () => setDone(task.id, task.done),
    );
  }

  function deleteTask(task) {
    setTasks((prev) => prev.filter((t) => t.id !== task.id));
    // 並び順は期限や日時から決まるので、戻せば元の位置に表示される
    showToast(`「${task.text}」を削除しました`, () =>
      setTasks((prev) => (prev.some((t) => t.id === task.id) ? prev : [...prev, task])),
    );
  }

  function handleTabKey(event) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const next = tab === "active" ? "done" : "active";
    setTab(next);
    tabRefs.current[next]?.focus();
  }

  const loading = tasks === null;
  const active = loading ? [] : sortActive(tasks.filter((t) => !t.done));
  const done = loading ? [] : sortDone(tasks.filter((t) => t.done));
  const counts = { active: active.length, done: done.length };
  const list = tab === "active" ? active : done;

  return (
    <main className="mx-auto w-full max-w-xl px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold sm:text-3xl">やることリスト</h1>

      <div
        role="tablist"
        aria-label="表示するタスク"
        className="mt-6 grid grid-cols-2 border-b-2 border-slate-200 dark:border-slate-800"
      >
        {TABS.map(({ id, label }) => {
          const selected = tab === id;
          return (
            <button
              key={id}
              ref={(el) => {
                tabRefs.current[id] = el;
              }}
              type="button"
              role="tab"
              id={`tab-${id}`}
              aria-selected={selected}
              aria-controls="task-panel"
              tabIndex={selected ? 0 : -1}
              onClick={() => setTab(id)}
              onKeyDown={handleTabKey}
              className={`-mb-0.5 flex min-h-12 items-center justify-center gap-2 border-b-4 text-base focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-blue-500 ${
                selected
                  ? "border-blue-700 font-bold text-blue-800 dark:border-blue-400 dark:text-blue-200"
                  : "border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
              }`}
            >
              {id === "done" && <CheckIcon size={18} />}
              {label}
              <span
                className={`min-w-7 rounded-full px-2 text-base ${
                  selected
                    ? "bg-blue-700 text-white dark:bg-blue-400 dark:text-slate-950"
                    : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {loading ? "–" : counts[id]}
                <span className="sr-only">件</span>
              </span>
            </button>
          );
        })}
      </div>

      <section
        id="task-panel"
        role="tabpanel"
        aria-labelledby={`tab-${tab}`}
        className="mt-5"
      >
        {loading ? (
          <p className="text-base text-slate-600 dark:text-slate-400" aria-busy="true">
            読み込み中…
          </p>
        ) : list.length === 0 ? (
          <EmptyState tab={tab} hasAny={tasks.length > 0} />
        ) : (
          <ul className="flex flex-col gap-2">
            {list.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                now={now}
                onToggle={() => toggleTask(task)}
                onEdit={() => setEditor({ task })}
                onDelete={() => deleteTask(task)}
              />
            ))}
          </ul>
        )}
      </section>

      {/* 右下の追加ボタン */}
      <button
        type="button"
        onClick={() => setEditor({ task: null })}
        className="fixed right-4 bottom-4 z-10 inline-flex min-h-14 items-center gap-2 rounded-full bg-blue-700 py-3 pr-6 pl-5 text-lg font-bold text-white shadow-lg hover:bg-blue-800 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-500 active:scale-95 sm:right-[max(1rem,calc(50%-18rem))]"
      >
        <PlusIcon size={24} />
        追加
      </button>

      {/* 「元に戻す」通知（追加ボタンの上に出す） */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-22 z-10 flex justify-center px-4"
      >
        {toast && (
          <div
            key={toast.id}
            className="toast-in pointer-events-auto flex w-full max-w-xl items-center justify-between gap-3 rounded-lg bg-slate-800 py-2 pr-2 pl-4 text-base text-white shadow-lg dark:bg-slate-100 dark:text-slate-900"
          >
            <span className="min-w-0 truncate">{toast.message}</span>
            <button
              type="button"
              onClick={runUndo}
              className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-md px-3 font-bold text-sky-300 underline-offset-2 hover:underline focus-visible:outline-3 focus-visible:outline-sky-300 dark:text-blue-800 dark:focus-visible:outline-blue-800"
            >
              <UndoIcon />
              元に戻す
            </button>
          </div>
        )}
      </div>

      {editor && (
        <TaskDialog
          key={editor.task?.id ?? "new"}
          task={editor.task}
          onSave={saveTask}
          onClose={() => setEditor(null)}
        />
      )}
    </main>
  );
}

function EmptyState({ tab, hasAny }) {
  let content;
  if (tab === "done") {
    content = (
      <>
        完了したタスクはまだありません。
        <br />
        やることにチェックを入れると、ここに移ります。
      </>
    );
  } else if (hasAny) {
    content = (
      <span className="inline-flex items-center gap-1 font-medium text-green-800 dark:text-green-300">
        <CheckIcon />
        やることはすべて完了しました！
      </span>
    );
  } else {
    content = (
      <>
        まだやることがありません。
        <br />
        右下の「＋ 追加」から追加しましょう。
      </>
    );
  }
  return (
    <p className="rounded-lg border-2 border-dashed border-slate-300 px-4 py-10 text-center text-base text-slate-600 dark:border-slate-700 dark:text-slate-400">
      {content}
    </p>
  );
}

function TaskItem({ task, now, onToggle, onEdit, onDelete }) {
  const overdue = !task.done && isOverdue(task, now);
  const due = formatDue(task, now);

  return (
    <li
      className={`task-in flex items-stretch gap-1 rounded-lg border-2 p-1 ${
        task.done
          ? "border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900/50"
          : overdue
            ? "border-red-300 bg-white dark:border-red-900 dark:bg-slate-900"
            : "border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900"
      }`}
    >
      <label className="flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center">
        <input
          type="checkbox"
          checked={task.done}
          onChange={onToggle}
          aria-label={
            task.done ? `「${task.text}」をやることに戻す` : `「${task.text}」を完了にする`
          }
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className="flex size-7 items-center justify-center rounded-md border-2 border-slate-500 text-white peer-checked:border-green-700 peer-checked:bg-green-700 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-500 dark:border-slate-400 dark:peer-checked:border-green-600 dark:peer-checked:bg-green-600"
        >
          {task.done && <CheckIcon />}
        </span>
      </label>

      <button
        type="button"
        onClick={onEdit}
        className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-2 text-left hover:bg-slate-50 focus-visible:outline-3 focus-visible:outline-blue-500 dark:hover:bg-slate-800/60"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span
            className={`text-base break-words ${
              task.done
                ? "text-slate-600 line-through dark:text-slate-400"
                : "font-medium text-slate-900 dark:text-slate-100"
            }`}
          >
            {task.done && <span className="sr-only">完了：</span>}
            {task.text}
          </span>
          {due && (
            <span
              className={`flex flex-wrap items-center gap-x-2 text-base ${
                overdue
                  ? "font-bold text-red-700 dark:text-red-300"
                  : "text-slate-700 dark:text-slate-300"
              }`}
            >
              <span className="inline-flex items-center gap-1">
                <CalendarIcon />
                <span className="sr-only">期限：</span>
                {due}
              </span>
              {overdue && (
                <span className="inline-flex items-center gap-1">
                  <WarningIcon size={18} />
                  期限切れ
                </span>
              )}
            </span>
          )}
          {task.detail && (
            <span className="line-clamp-1 text-base text-slate-600 dark:text-slate-400">
              {task.detail}
            </span>
          )}
        </span>
        <span className="sr-only">（タップして編集）</span>
        <span className="text-slate-500 dark:text-slate-400">
          <ChevronIcon />
        </span>
      </button>

      <button
        type="button"
        onClick={onDelete}
        aria-label={`「${task.text}」を削除`}
        className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1 self-center rounded-md border-2 border-transparent px-2 text-base font-medium text-red-700 hover:border-red-200 hover:bg-red-50 focus-visible:outline-3 focus-visible:outline-blue-500 active:scale-95 dark:text-red-300 dark:hover:border-red-900 dark:hover:bg-red-950"
      >
        <TrashIcon />
        <span aria-hidden="true">削除</span>
      </button>
    </li>
  );
}
