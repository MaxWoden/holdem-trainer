

import { useActionState } from "react";
import { buttonClass } from "@/components/ui/button";
import { authenticatedRequest } from "@/frontend/src/session";

export function PromoteForm({ id, changed }: { id: string; changed: () => void }) {
  const [error, action, pending] = useActionState(async () => {
    try {
      const res = await authenticatedRequest("/admin/users/" + id + "/promote", "POST");
      if (res.ok) { changed(); return ""; }
    } catch { return "Нет связи с сервером"; }
    return "Не удалось назначить менеджера";
  }, "");
  return <form action={action} onSubmit={event => {
    if (!window.confirm("Назначить этого игрока менеджером и разрешить ему управлять балансами игроков?")) {
      event.preventDefault();
    }
  }}>
    <button disabled={pending} className={buttonClass({ variant: "outline" })}>
      {pending ? "Назначаем…" : "Назначить менеджером"}
    </button>
    {error && <p role="alert">{error}</p>}
  </form>;
}
