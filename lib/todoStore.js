// localStorage に保存するタスクの読み書きをまとめたストア。
// React からは useSyncExternalStore で購読する（サーバー描画時は null = 読み込み中）。

const STORAGE_KEY = "todo-app:tasks";
const EMPTY = [];

const listeners = new Set();
let cachedRaw;
let cachedTasks = EMPTY;
let memoryOnly = false;

function isTask(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    typeof value.id === "string" &&
    typeof value.text === "string" &&
    typeof value.done === "boolean"
  );
}

function parse(raw) {
  if (!raw) return EMPTY;
  try {
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data.filter(isTask) : EMPTY;
  } catch {
    return EMPTY;
  }
}

function readRaw() {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    // プライベートモード等で localStorage が使えない場合
    return null;
  }
}

function emit() {
  listeners.forEach((listener) => listener());
}

export function subscribe(listener) {
  listeners.add(listener);
  // 別タブでの変更も反映する
  const onStorage = (event) => {
    if (event.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function getSnapshot() {
  if (memoryOnly) return cachedTasks;
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedTasks = parse(raw);
  }
  return cachedTasks;
}

export function getServerSnapshot() {
  return null;
}

export function setTasks(update) {
  const next = typeof update === "function" ? update(getSnapshot()) : update;
  const raw = JSON.stringify(next);
  try {
    window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    // 保存できなくても、このページを開いている間はメモリ上で動くようにする
    memoryOnly = true;
  }
  cachedRaw = raw;
  cachedTasks = next;
  emit();
}

export function createId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
