import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import ace from "@/public/cards/AS.png";
import king from "@/public/cards/KH.png";
import { getCurrentUser, hasRefreshSession, roleHome } from "@/lib/auth";
import { buttonClass } from "@/components/ui/button";

async function MainActions() {
  const user = await getCurrentUser();
  if (user) {
    return <Link className={buttonClass()} href={roleHome(user.role)}>
      {user.role === "PLAYER" ? "Открыть анализатор" : "Открыть панель управления"}
    </Link>;
  }
  if (await hasRefreshSession()) return null;
  return <>
    <Link className={buttonClass()} href="/login">Войти</Link>
    <Link className={buttonClass({ variant: "outline" })} href="/poker-guide">Правила игры</Link>
  </>;
}

export default function HomePage() {
  return (
    <section className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-line bg-[radial-gradient(ellipse_at_top_right,#215542,#0c201a_65%,#0a1410)] md:min-h-[28rem] md:grid-cols-[3fr_2fr] md:items-center">
      <div aria-hidden="true" className="relative mx-auto mt-8 h-44 w-52 md:order-last md:mt-0 md:h-72 md:w-72">
        <Image src={king} alt="" sizes="(min-width: 768px) 168px, 106px" className="absolute left-[8%] top-[4%] w-[51%] -rotate-[17deg] rounded-lg shadow-xl" />
        <Image src={ace} alt="" sizes="(min-width: 768px) 168px, 106px" className="absolute right-[8%] top-[14%] w-[51%] rotate-[12deg] rounded-lg shadow-2xl" />
      </div>
      <div className="space-y-5 p-6 md:p-12">
        <h1 className="font-display text-3xl leading-tight text-ink sm:text-5xl">Тренажёр техасского холдема</h1>
        <p className="leading-relaxed text-ink/90">Изучай комбинации, проверяй шансы на победу и играй один на один на виртуальные фишки. После партии можно сохранить флоп и разобрать раздачу.</p>
        <div className="flex min-h-11 flex-wrap items-center gap-3">
          <Suspense fallback={null}><MainActions /></Suspense>
        </div>
      </div>
    </section>
  );
}
