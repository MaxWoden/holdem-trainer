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
  return <><RegisterForm invite={invite}/><p>Уже есть аккаунт? <Link href={invite ? `/login?invite=${invite}` : "/login"} className="text-gold underline">Войти</Link></p></>;
}
export default function RegisterPage({searchParams}: {searchParams:Params}) {
  return <div className="mx-auto max-w-sm space-y-6"><h1 className="font-display text-3xl">Регистрация</h1>
    <Suspense fallback={null}><Content searchParams={searchParams}/></Suspense></div>;
}
