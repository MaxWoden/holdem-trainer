import { inviteId } from "@/lib/duel-invite";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Вход",
};

type Params = Promise<{ registered?: string; invite?: string }>;
async function Content({ searchParams }: { searchParams: Params }) {
  const params = await searchParams;
  const invite = inviteId(params.invite);
  return <>
    {params.registered === "1" && <p>Аккаунт создан. Теперь войди.</p>}
    {invite && <p className="text-muted">После входа ты вернёшься к приглашению за стол.</p>}
    <LoginForm invite={invite}/>
    <p>Нет аккаунта? <Link href={invite ? `/register?invite=${invite}` : "/register"} className="text-gold underline">Зарегистрироваться</Link></p>
  </>;
}
export default function LoginPage({ searchParams }: { searchParams: Params }) {
  return <div className="mx-auto max-w-sm space-y-6"><h1 className="font-display text-3xl">Вход</h1>
    <Suspense fallback={null}><Content searchParams={searchParams}/></Suspense></div>;
}
