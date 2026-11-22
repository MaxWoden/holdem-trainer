"use client";

import { useActionState } from "react";
import { logout, type AuthFormResult } from "@/app/_actions/auth";
import { SubmitButton } from "@/components/ui/SubmitButton";

const initialState: AuthFormResult = { ok: false, message: "" };

export function LogoutForm() {
  const [state, action] = useActionState(logout, initialState);

  return (
    <form action={action} className="space-y-2">
      <SubmitButton pendingText="Выходим...">Выйти</SubmitButton>
      {state.message && <p role="alert" className="text-sm text-loss">{state.message}</p>}
    </form>
  );
}
