import { Suspense } from "react";
import { DuelTable } from "./table";
async function Room({params}: {params: Promise<{id:string}>}) {
  return <DuelTable id={(await params).id} />;
}
export default function Page({params}: {params: Promise<{id:string}>}) {
  return <Suspense fallback={<p>Загружаем стол…</p>}><Room params={params}/></Suspense>;
}
