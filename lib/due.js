// 期限（期日 "YYYY-MM-DD" ＋ 任意の時間 "HH:MM"）の計算と表示

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

// 期限の日時（ミリ秒）。時間がなければその日の終わり。期日がなければ null
export function dueTimestamp(task) {
  if (!task.dueDate) return null;
  const [y, m, d] = task.dueDate.split("-").map(Number);
  if (!y || !m || !d) return null;
  if (task.dueTime) {
    const [hh, mm] = task.dueTime.split(":").map(Number);
    return new Date(y, m - 1, d, hh || 0, mm || 0).getTime();
  }
  return new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
}

export function isOverdue(task, now) {
  const due = dueTimestamp(task);
  return due !== null && now > due;
}

// 例: 12/10(水) 18:00 。今年以外は年も付ける
export function formatDue(task, now) {
  if (!task.dueDate) return "";
  const [y, m, d] = task.dueDate.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const thisYear = new Date(now).getFullYear();
  const prefix = y === thisYear ? "" : `${y}/`;
  const time = task.dueTime ? ` ${task.dueTime}` : "";
  return `${prefix}${m}/${d}(${WEEKDAYS[date.getDay()]})${time}`;
}

// やること: 期限の近い順 → 期限なし（新しい順）
export function sortActive(tasks) {
  return [...tasks].sort((a, b) => {
    const da = dueTimestamp(a);
    const db = dueTimestamp(b);
    if (da !== null && db !== null && da !== db) return da - db;
    if (da !== null && db === null) return -1;
    if (da === null && db !== null) return 1;
    return (b.createdAt ?? 0) - (a.createdAt ?? 0);
  });
}

// 完了: 完了した日時の新しい順
export function sortDone(tasks) {
  return [...tasks].sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
}
