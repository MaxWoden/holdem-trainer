import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

async function SignedIn({ children }: { children: React.ReactNode }) {
  if (!await getCurrentUser()) redirect("/login");
  return children;
}

export default function LeaderboardLayout({ children }: { children: React.ReactNode }) {
  return <Suspense><SignedIn>{children}</SignedIn></Suspense>;
}
