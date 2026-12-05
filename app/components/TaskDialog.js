"use client";

import { useEffect, useRef, useState } from "react";
import { CloseIcon, WarningIcon } from "./Icons";

const fieldClass =
  "min-h-12 w-full rounded-lg border-2 border-slate-300 bg-white px-3 text-base text-slate-900 placeholder:text-slate-500 focus:border-blue-600 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-red-600 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-400 dark:aria-invalid:border-red-400";

const labelClass = "mb-1 block text-base font-bold text-slate-800 dark:text-slate-200";
const optional = (
  <span className="ml-1 text-base font-normal text-slate-600 dark:text-slate-400">（任意）</span>
);

// 追加・編集で共通の入力画面。task を渡すと編集、null なら追加
export default function TaskDialog({ task, onSave, onClose }) {
  const dialogRef = useRef(null);
  const nameRef = useRef(null);
  const isEdit = Boolean(task);
  const [text, setText] = useState(task?.text ?? "");
  const [detail, setDetail] = useState(task?.detail ?? "");
  const [dueDate, setDueDate] = useState(task?.dueDate ?? "");
  const [dueTime, setDueTime] = useState(task?.dueTime ?? "");
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    nameRef.current?.focus();
  }, []);

  function handleSubmit(event) {
    event.preventDefault();
    const name = text.trim();
    if (!name) {
      setError("やること名を入力してください");
      nameRef.current?.focus();
      return;
    }
    onSave({
      text: name,
      detail: detail.trim(),
      dueDate,
      dueTime: dueDate ? dueTime : "",
    });
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="task-dialog-title"
      onClose={onClose}
      onClick={(e) => {
        // 背景（パネルの外）をタップしたら閉じる
        if (e.target === dialogRef.current) dialogRef.current.close();
      }}
      className="dialog-in m-0 mt-auto max-h-[92dvh] w-full max-w-none rounded-t-2xl bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-black/50 sm:m-auto sm:max-w-lg sm:rounded-2xl dark:bg-slate-900 dark:text-slate-100"
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="task-dialog-title" className="text-xl font-bold">
            {isEdit ? "やることを編集" : "やることを追加"}
          </h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="閉じる"
            className="-mr-2 inline-flex size-11 items-center justify-center rounded-md text-slate-700 hover:bg-slate-100 focus-visible:outline-3 focus-visible:outline-blue-500 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <CloseIcon />
          </button>
        </div>

        <div>
          <label htmlFor="task-name" className={labelClass}>
            やること名
            <span className="ml-1 text-base font-normal text-red-700 dark:text-red-300">（必須）</span>
          </label>
          <input
            id="task-name"
            ref={nameRef}
            type="text"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError("");
            }}
            placeholder="例：レポートを書く"
            maxLength={200}
            autoComplete="off"
            aria-invalid={error ? "true" : "false"}
            aria-describedby={error ? "task-name-error" : undefined}
            className={fieldClass}
          />
          {error && (
            <p
              id="task-name-error"
              className="mt-2 flex items-center gap-1 text-base font-medium text-red-700 dark:text-red-300"
            >
              <WarningIcon />
              {error}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="task-detail" className={labelClass}>
            詳細{optional}
          </label>
          <textarea
            id="task-detail"
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            placeholder="例：第3章まで。参考文献を3つ以上"
            rows={3}
            maxLength={1000}
            className={`${fieldClass} py-2 leading-relaxed`}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="task-date" className={labelClass}>
              期日{optional}
            </label>
            <input
              id="task-date"
              type="date"
              value={dueDate}
              onChange={(e) => {
                setDueDate(e.target.value);
                if (!e.target.value) setDueTime("");
              }}
              className={fieldClass}
            />
          </div>
          <div>
            <label htmlFor="task-time" className={labelClass}>
              期限の時間{optional}
            </label>
            <input
              id="task-time"
              type="time"
              value={dueTime}
              onChange={(e) => setDueTime(e.target.value)}
              disabled={!dueDate}
              aria-describedby="task-time-hint"
              className={fieldClass}
            />
          </div>
          <p id="task-time-hint" className="col-span-2 -mt-1 text-base text-slate-600 dark:text-slate-400">
            {dueDate ? (
              <button
                type="button"
                onClick={() => {
                  setDueDate("");
                  setDueTime("");
                }}
                className="min-h-11 font-medium text-blue-700 underline underline-offset-2 dark:text-blue-300"
              >
                期限をなしにする
              </button>
            ) : (
              "時間は期日を選ぶと入力できます"
            )}
          </p>
        </div>

        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="min-h-12 flex-1 rounded-lg border-2 border-slate-300 px-4 text-base font-bold text-slate-800 hover:bg-slate-100 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-500 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            キャンセル
          </button>
          <button
            type="submit"
            className="min-h-12 flex-1 rounded-lg bg-blue-700 px-4 text-base font-bold text-white hover:bg-blue-800 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-500 active:scale-95"
          >
            {isEdit ? "保存" : "追加する"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
