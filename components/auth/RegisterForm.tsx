"use client";

import { useActionState } from "react";
import { register, type AuthFormResult } from "@/app/_actions/auth";
import { SubmitButton } from "@/components/ui/SubmitButton";

const initialState: AuthFormResult = { ok: false, message: "" };
const inputClass = "rounded-lg border border-line bg-bg px-4 py-2 text-ink";

export function RegisterForm({ invite }: { invite: string }) {
  const [state, formAction] = useActionState(register, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-card border border-line bg-surface p-6">
      <input type="hidden" name="invite" value={invite} />
      <label htmlFor="name" className="text-sm text-muted">Имя</label>
      <input id="name" name="name" autoComplete="name" required className={inputClass} />

      <label htmlFor="email" className="text-sm text-muted">Email</label>
      <input id="email" name="email" type="email" autoComplete="email" required className={inputClass} />

      <label htmlFor="password" className="text-sm text-muted">Пароль</label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        required
        className={inputClass}
      />

      <SubmitButton pendingText="Регистрируем...">Зарегистрироваться</SubmitButton>

      {state.message && <p role="alert" className="text-sm text-loss">{state.message}</p>}
    </form>
  );
}
