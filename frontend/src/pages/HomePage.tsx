import { Link } from "react-router-dom";
import type { User } from "../session";
import { buttonClass } from "@/components/ui/button";
export default function HomePage({ user }: { user?: User | null }) {
  return (
    <section className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-line bg-[radial-gradient(ellipse_at_top_right,#215542,#0c201a_65%,#0a1410)] md:min-h-[28rem] md:grid-cols-[3fr_2fr] md:items-center">
      <div aria-hidden="true" className="relative mx-auto mt-8 h-44 w-52 md:order-last md:mt-0 md:h-72 md:w-72">
        <img src="/cards/KH.png" alt="" sizes="(min-width: 768px) 168px, 106px" className="absolute left-[8%] top-[4%] w-[51%] -rotate-[17deg] rounded-lg shadow-xl" />
        <img src="/cards/AS.png" alt="" sizes="(min-width: 768px) 168px, 106px" className="absolute right-[8%] top-[14%] w-[51%] rotate-[12deg] rounded-lg shadow-2xl" />
      </div>
      <div className="space-y-5 p-6 md:p-12">
        <h1 className="font-display text-3xl leading-tight text-ink sm:text-5xl">Тренажёр техасского холдема</h1>
        <p className="leading-relaxed text-ink/90">Изучай комбинации, проверяй шансы на победу и играй один на один на виртуальные фишки. После партии можно сохранить флоп и разобрать раздачу.</p>
        <div className="flex min-h-11 flex-wrap items-center gap-3">
          <Link className={buttonClass()} to={user ? user.role === "PLAYER" ? "/poker-analysis" : "/admin" : "/login"}>{user ? user.role === "PLAYER" ? "Открыть анализатор" : "Управление" : "Войти"}</Link>
          <Link className={buttonClass({variant:"outline"})} to="/poker-guide">Правила игры</Link>
        </div>
      </div>
    </section>
  );
}
