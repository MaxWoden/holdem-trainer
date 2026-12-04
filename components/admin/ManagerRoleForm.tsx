

import { useActionState } from "react";
import { buttonClass } from "@/components/ui/button";
import { authenticatedRequest } from "@/frontend/src/session";

export function ManagerRoleForm({ id, isManager, changed }: { id: string; isManager: boolean; changed: () => void }) {
  const operation = isManager ? "demote" : "promote";
  const label = isManager ? "Снять роль менеджера" : "Назначить менеджером";
  const confirmation = isManager
    ? "Снять роль менеджера и вернуть пользователю права игрока?"
    : "Назначить этого игрока менеджером и разрешить ему управлять балансами игроков?";
  const [error, action, pending] = useActionState(async () => {
    try {
      const res = await authenticatedRequest(`/admin/users/${id}/${operation}`, "POST");
      if (res.ok) { changed(); return ""; }
    } catch { return "Нет связи с сервером"; }
    return isManager ? "Не удалось снять роль менеджера" : "Не удалось назначить менеджера";
  }, "");
  return <form action={action} onSubmit={event => {
    if (!window.confirm(confirmation)) {
      event.preventDefault();
    }
  }}>
    <button disabled={pending} className={buttonClass({ variant: "outline" })}>
      {pending ? "Сохраняем…" : label}
    </button>
    {error && <p role="alert">{error}</p>}
  </form>;
}
