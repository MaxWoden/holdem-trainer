"use client";

import { useActionState } from "react";
import { login, type AuthFormResult } from "@/app/_actions/auth";
import { SubmitButton } from "@/components/ui/SubmitButton";

const initialState: AuthFormResult = { ok: false, message: "" };

export function LoginForm({ invite }: { invite: string }) {
  const [state, formAction] = useActionState(login, initialState);

  return (
    <form
      action={formAction}
      className="flex flex-col gap-3 rounded-card border border-line bg-surface p-6"
    >
      <input type="hidden" name="invite" value={invite} />
      <label htmlFor="email" className="text-sm text-muted">
        Email
      </label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        required
        className="rounded-lg border border-line bg-bg px-4 py-2 text-ink"
      />

      <label htmlFor="password" className="text-sm text-muted">
        Пароль
      </label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        className="rounded-lg border border-line bg-bg px-4 py-2 text-ink"
      />

      <SubmitButton pendingText="Входим...">Войти</SubmitButton>

      {state.message && (
        <p className="text-sm text-loss">{state.message}</p>
      )}
    </form>
  );
}
