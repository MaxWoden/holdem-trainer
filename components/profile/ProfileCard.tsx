import { redirect } from "next/navigation";
import { logout } from "@/app/_actions/auth";
import { getCurrentUser } from "@/lib/auth";
import { getBalance } from "@/lib/wallet";
import { formatChips } from "@/lib/format";
import { SubmitButton } from "@/components/ui/SubmitButton";

export async function ProfileCard() {
  const user = await getCurrentUser();

  // Настоящая проверка: proxy пропустит любую куку, даже session=999,
  // а здесь убеждаемся, что такой пользователь действительно есть.
  if (!user) redirect("/login");

  const balance = await getBalance(user.id);

  return (
    <div className="max-w-md space-y-6 rounded-card border border-line bg-surface p-6">
      <dl className="space-y-3 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Имя</dt>
          <dd>{user.name}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Email</dt>
          <dd>{user.email}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Баланс</dt>
          <dd className="font-semibold text-gold">
            {formatChips(balance)} фишек
          </dd>
        </div>
      </dl>

      <form action={logout}>
        <SubmitButton pendingText="Выходим...">Выйти</SubmitButton>
      </form>
    </div>
  );
}
