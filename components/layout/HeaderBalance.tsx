import Link from "next/link";
import { getCurrentUser, hasRefreshSession } from "@/lib/auth";
import { SessionRecovery } from "@/components/auth/SessionRecovery";
import { getCurrentBalance } from "@/lib/wallet";
import { formatChips } from "@/lib/format";

// Баланс зависит от куки конкретного запроса, поэтому в layout он стоит
// внутри Suspense: остальная шапка остаётся в статической оболочке.
// После ставки экшен вызывает refresh(), и этот компонент перерисовывается.
export async function HeaderBalance() {
  const user = await getCurrentUser();

  if (!user) {
    if (await hasRefreshSession()) return <SessionRecovery compact />;

    return (
      <Link
        href="/login"
        className="ml-auto shrink-0 rounded-full border border-gold/60 px-4 py-1.5 text-sm font-semibold text-gold transition-colors hover:bg-gold/10"
      >
        Войти
      </Link>
    );
  }

  const balance = await getCurrentBalance();

  return (
    <Link
      href="/profile"
      className="ml-auto flex shrink-0 items-center gap-2 rounded-full border border-gold/40 bg-surface px-4 py-1.5 text-sm transition-colors hover:border-gold"
    >
      <span className="hidden text-muted sm:inline">{user.name}</span>
      <span className="font-semibold text-gold">
        {balance === undefined ? "Баланс недоступен" : `${formatChips(balance)} фишек`}
      </span>
    </Link>
  );
}
