// 「期限切れ」判定用の現在時刻。1分ごとに更新する（サーバー描画時は 0）
import { useSyncExternalStore } from "react";

const MINUTE = 60_000;

function subscribe(listener) {
  const id = setInterval(listener, MINUTE);
  const onVisible = () => document.visibilityState === "visible" && listener();
  document.addEventListener("visibilitychange", onVisible);
  return () => {
    clearInterval(id);
    document.removeEventListener("visibilitychange", onVisible);
  };
}

// 同じ分の間は同じ値を返す（useSyncExternalStore の要件）
function getSnapshot() {
  return Math.floor(Date.now() / MINUTE) * MINUTE;
}

function getServerSnapshot() {
  return 0;
}

export function useNow() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
