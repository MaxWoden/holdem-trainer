import Link from "next/link";
import { logout } from "@/app/_actions/auth";
import { getCurrentUser } from "@/lib/auth";
import { SubmitButton } from "@/components/ui/SubmitButton";

export async function Greeting() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <p className="text-muted">
        <Link href="/login" className="text-gold hover:underline">
          Войди
        </Link>
        , чтобы играть.
      </p>
    );
  }

  return (
    <form action={logout} className="flex flex-wrap items-center gap-4">
      <p className="text-lg">
        Привет, <span className="text-gold">{user.name}</span>!
      </p>
      <SubmitButton pendingText="Выходим...">Выйти</SubmitButton>
    </form>
  );
}
