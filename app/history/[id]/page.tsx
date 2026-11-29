import Link from "next/link";
import { Suspense } from "react";
import { getSavedDeal } from "@/lib/poker-history";
import { SavedTable } from "@/components/poker/SavedTable";

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const deal = await getSavedDeal(id);
  return <>
    <SavedTable deal={deal} hands={deal.hands} />
    {deal.player1.length && deal.player2.length ? <Link className="inline-block rounded-lg bg-gold px-4 py-2 font-semibold text-black"
      href={`/poker-analysis?saved=${deal.id}`}>Открыть в анализаторе</Link> : <p>Раздача завершилась пасом. Шансы против скрытой руки не вычислялись.</p>}
  </>;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return <section className="mx-auto max-w-3xl space-y-4">
    <Link href="/poker-history" className="text-sm text-muted underline">← Мои раздачи</Link>
    <h1 className="font-display text-3xl">Сохранённая раздача</h1>
    <Suspense fallback={<p>Загружаем карты…</p>}><Detail params={params} /></Suspense>
  </section>;
}
