"use client";

import { useActionState, useState } from "react";
import { register, type AuthFormResult } from "@/app/_actions/auth";
import { PasswordField } from "./PasswordField";
import { SubmitButton } from "@/components/ui/SubmitButton";

const initialState: AuthFormResult = { ok: false, message: "" };
function passwordsMatch(form: HTMLFormElement) {
  const fields = new FormData(form);
  return fields.get("password") === fields.get("confirmPassword");
}

export function RegisterForm({ invite }: { invite: string }) {
  const [state, formAction] = useActionState(register, initialState);

  const [touched, setTouched] = useState(false);
  const [mismatch, setMismatch] = useState(false);

  return (
    <form action={formAction} className="auth-form"
      onInput={event => {
        if (touched) setMismatch(!passwordsMatch(event.currentTarget));
      }}
      onSubmit={event => {
        if (!passwordsMatch(event.currentTarget)) {
          event.preventDefault();
          setTouched(true);
          setMismatch(true);
          event.currentTarget.querySelector<HTMLInputElement>("#confirmPassword")?.focus();
        }
      }}>
      <input type="hidden" name="invite" value={invite} />
      <label htmlFor="name" className="text-sm text-ink">Имя</label>
      <input id="name" name="name" autoComplete="name" required className="auth-input" />

      <label htmlFor="email" className="text-sm text-ink">Электронная почта</label>
      <input id="email" name="email" type="email" autoComplete="email" required className="auth-input" />

      <PasswordField name="password" label="Пароль" autoComplete="new-password" minLength={8} hint="Минимум 8 символов" />
      <PasswordField name="confirmPassword" label="Повторите пароль" autoComplete="new-password"
        onBlur={event => {
          setTouched(true);
          setMismatch(!passwordsMatch(event.currentTarget.form!));
        }}
        error={mismatch ? "Пароли не совпадают" : undefined} />

      <SubmitButton pendingText="Регистрируем...">Зарегистрироваться</SubmitButton>

      {state.message && <p role="alert" className="text-sm text-loss">{state.message}</p>}
    </form>
  );
}
