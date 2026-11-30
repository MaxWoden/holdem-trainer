import { Suspense } from "react";
import { inviteId } from "@/lib/duel-invite";
import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "Регистрация",
};

type Params = Promise<{invite?:string}>;
async function Content({searchParams}: {searchParams:Params}) {
  const invite = inviteId((await searchParams).invite);
  return <><RegisterForm invite={invite}/><p className="text-center text-sm text-muted">Уже есть аккаунт? <Link href={invite ? `/login?invite=${invite}` : "/login"} className="text-gold underline">Войти</Link></p></>;
}
export default function RegisterPage({searchParams}: {searchParams:Params}) {
  return <div className="mx-auto w-full max-w-md space-y-6 rounded-card border border-line bg-surface p-5 sm:p-8"><h1 className="font-display text-3xl">Регистрация</h1>
    <Suspense fallback={null}><Content searchParams={searchParams}/></Suspense></div>;
}
