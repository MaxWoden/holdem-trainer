import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Вход",
};

// Папка (auth) — группа маршрутов: в URL не попадает, адрес просто /login.
export default function LoginPage() {
  return (
    <div className="mx-auto max-w-sm space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Вход</h1>
        <p className="mt-2 text-sm text-muted">
          Тестовый аккаунт: max@fishka.dev / 123456
        </p>
      </div>

      <LoginForm />
    </div>
  );
}
