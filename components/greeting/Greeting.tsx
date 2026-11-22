import Link from "next/link";
import { LogoutForm } from "@/components/auth/LogoutForm";
import { getCurrentUser } from "@/lib/auth";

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
    <div className="flex flex-wrap items-center gap-4">
      <p className="text-lg">
        Привет, <span className="text-gold">{user.name}</span>!
      </p>
      <LogoutForm />
    </div>
  );
}
