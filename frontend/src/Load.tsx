import { useState, useEffect, type ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { authenticatedRequest } from "./session";
export function Load<T>({ path, children, live = false, revision = 0 }: { path: string; live?: boolean; revision?: number; children: (data: T) => ReactNode }) {
  const [data, setData] = useState<T>();
  const [status, setStatus] = useState(0);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true;
    let pending = false;
    async function load() {
      if (pending) return;
      pending = true;
      try {
        const response = await authenticatedRequest(path);
        if (!response.ok) {
          if (active) setStatus(response.status);
          return;
        }
        const value = await response.json();
        if (active) { setData(value); setStatus(0); }
      } catch { if (active) setStatus(503); } finally { pending = false; }
    }
    void load();
    const timer = live ? window.setInterval(() => { if (!document.hidden) void load(); }, 5000) : undefined;
    return () => { active = false; clearInterval(timer); };
  }, [path, attempt, live, revision]);
  if (status === 401) return <Navigate to="/login" replace />;
  if (status === 403) return <p>Доступ ограничен.</p>;
  if (status === 404 || status === 400) return <p>Запись не найдена.</p>;
  if (status) return <p role="alert">Не удалось загрузить данные. <button onClick={() => { setStatus(0); retry(i => i + 1); }}>Повторить</button></p>;
  return data === undefined ? <p role="status">Загрузка…</p> : children(data);
}
