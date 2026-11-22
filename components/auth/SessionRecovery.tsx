"use client";

import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { restoreSession, type AuthFormResult } from "@/app/_actions/auth";
import { SubmitButton } from "@/components/ui/SubmitButton";

const initialState: AuthFormResult = { ok: false, message: "" };

export function SessionRecovery({ compact = false }: { compact?: boolean }) {
  const pathname = usePathname();
  const [state, formAction, pending] = useActionState(restoreSession, initialState);
  const form = useRef<HTMLFormElement>(null);
  const attempted = useRef(false);
  const profilePage = pathname === "/profile" || pathname.startsWith("/profile/");
  const authPage = pathname === "/login" || pathname === "/register";
  const enabled = !compact || (!profilePage && !authPage);

  useEffect(() => {
    if (enabled && !attempted.current && form.current) {
      attempted.current = true;
      form.current.requestSubmit();
    }
  }, [enabled]);

  if (!enabled) {
    return null;
  }

  const className = compact ? "ml-auto shrink-0 space-y-1 text-sm" : "space-y-2 text-sm";

  if (state.ok) {
    return <p role="status" className={className}>Обновляем данные…</p>;
  }

  return (
    <div className={className}>
      <form action={formAction} ref={form}>
        <SubmitButton variant="outline" size="sm" pendingText="Восстанавливаем...">
          Восстановить вход
        </SubmitButton>
      </form>
      {state.message && !pending && (
        <p role="alert" className="text-loss">
          {state.message} <Link href="/login" className="text-gold underline">К форме входа</Link>
        </p>
      )}
    </div>
  );
}
