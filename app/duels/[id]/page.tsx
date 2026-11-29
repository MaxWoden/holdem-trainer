import { getCurrentUser } from "@/lib/auth";
import { Suspense } from "react";
import { DuelTable } from "./table";
async function Room({params}: {params: Promise<{id:string}>}) {
  const [{id}, user] = await Promise.all([params, getCurrentUser()]);
  return <DuelTable key={id + ":" + (user?.id ?? "guest")} id={id} />;
}
export default function Page({params}: {params: Promise<{id:string}>}) {
  return <Suspense fallback={<p>Загружаем стол…</p>}><Room params={params}/></Suspense>;
}
