"use client";

import { useActionState } from "react";
import { buttonClass } from "@/components/ui/button";
import { promotePlayer } from "@/app/admin/promote-action";

export function PromoteForm({ id }: { id: string }) {
  const [error, action, pending] = useActionState(promotePlayer.bind(null, id), "");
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
