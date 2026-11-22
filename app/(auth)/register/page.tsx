import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "Регистрация",
};

export default function RegisterPage() {
  return (
    <div className="mx-auto max-w-sm space-y-6">
      <h1 className="font-display text-3xl font-bold">Регистрация</h1>
      <RegisterForm />
      <p className="text-sm text-muted">
        Уже есть аккаунт? <Link href="/login" className="text-gold underline">Войти</Link>
      </p>
    </div>
  );
}
