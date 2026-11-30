"use client";

import { useActionState } from "react";
import { login, type AuthFormResult } from "@/app/_actions/auth";
import { PasswordField } from "./PasswordField";
import { SubmitButton } from "@/components/ui/SubmitButton";

const initialState: AuthFormResult = { ok: false, message: "" };

export function LoginForm({ invite }: { invite: string }) {
  const [state, formAction] = useActionState(login, initialState);

  return (
    <form
      action={formAction}
      className="auth-form"
    >
      <input type="hidden" name="invite" value={invite} />
      <label htmlFor="email" className="text-sm text-ink">
        Электронная почта
      </label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        required
        className="auth-input"
      />

      <PasswordField name="password" label="Пароль" autoComplete="current-password" />

      <SubmitButton pendingText="Входим...">Войти</SubmitButton>

      {state.message && (
        <p className="text-sm text-loss">{state.message}</p>
      )}
    </form>
  );
}
