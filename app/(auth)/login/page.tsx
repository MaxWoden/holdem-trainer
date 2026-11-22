import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Вход",
};

type LoginSearchParams = Promise<{ registered?: string }>;

async function RegistrationNotice({ searchParams }: { searchParams: LoginSearchParams }) {
  const { registered } = await searchParams;

  if (registered !== "1") {
    return null;
  }

  return <p role="status" className="text-sm text-muted">Аккаунт создан. Теперь войди.</p>;
}

export default function LoginPage({ searchParams }: { searchParams: LoginSearchParams }) {
  return (
    <div className="mx-auto max-w-sm space-y-6">
      <h1 className="font-display text-3xl font-bold">Вход</h1>
      <Suspense fallback={null}>
        <RegistrationNotice searchParams={searchParams} />
      </Suspense>
      <LoginForm />
      <p className="text-sm text-muted">
        Нет аккаунта? <Link href="/register" className="text-gold underline">Зарегистрироваться</Link>
      </p>
    </div>
  );
}
