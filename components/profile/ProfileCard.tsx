import { redirect } from "next/navigation";
import { LogoutForm } from "@/components/auth/LogoutForm";
import { SessionRecovery } from "@/components/auth/SessionRecovery";
import { getCurrentUser, hasRefreshSession } from "@/lib/auth";
import { getCurrentBalance } from "@/lib/wallet";
import { formatChips } from "@/lib/format";

export async function ProfileCard() {
  const user = await getCurrentUser();
  if (!user) {
    if (await hasRefreshSession()) return <SessionRecovery />;

    redirect("/login");
  }

  const balance = await getCurrentBalance();

  return (
    <div className="max-w-md space-y-6 rounded-card border border-line bg-surface p-6">
      <dl className="space-y-3 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Имя</dt>
          <dd>{user.name}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Email</dt>
          <dd>{user.email ?? "—"}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Баланс</dt>
          <dd className="font-semibold text-gold">
            {balance === undefined ? "Недоступен" : `${formatChips(balance)} фишек`}
          </dd>
        </div>
      </dl>

      <LogoutForm />
    </div>
  );
}
