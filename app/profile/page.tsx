import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileCard } from "@/components/profile/ProfileCard";

export const metadata: Metadata = {
  title: "Профиль",
};

export default function ProfilePage() {
  return (
    <div className="space-y-8">
      <h1 className="font-display text-3xl font-bold">Профиль</h1>

      {/* Куки зависят от запроса, поэтому их чтение — за границей Suspense. */}
      <Suspense fallback={<p className="text-muted">Загружаем профиль...</p>}>
        <ProfileCard />
      </Suspense>
    </div>
  );
}
