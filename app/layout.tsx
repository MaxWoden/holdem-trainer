import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Inter, Unbounded } from "next/font/google";
import { HeaderBalance } from "@/components/layout/HeaderBalance";
import { getCurrentUser } from "@/lib/auth";
import { NavLinks } from "@/components/layout/NavLinks";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-inter",
});

const unbounded = Unbounded({
  subsets: ["latin", "cyrillic"],
  variable: "--font-unbounded",
});

export const metadata: Metadata = {
  title: {
    default: "Фишка — анализ покерных раздач",
    template: "%s · Фишка",
  },
  description: "Тренажёр техасского холдема с анализом вероятностей, учебными дуэлями и разбором раздач.",
};

async function Navigation() {
  const user = await getCurrentUser();
  return <NavLinks manager={user?.role === "MANAGER" || user?.role === "ADMIN"} />;
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className={`${inter.variable} ${unbounded.variable}`}>
      <body className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-30 border-b border-line bg-bg/80 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:gap-6">
            <Link
              href="/"
              className="flex shrink-0 items-center gap-2 font-display text-xl font-bold text-gold"
            >
              {/* Логотип: фишка из CSS — круг с пунктирной каймой */}
              <span
                aria-hidden
                className="h-7 w-7 rounded-full border-4 border-dashed border-gold bg-gold/20"
              />
              Фишка
            </Link>

            {/* usePathname внутри — на всякий случай за границей Suspense */}
            <Suspense fallback={null}>
              <Navigation />
            </Suspense>

            <Suspense
              fallback={
                <div className="ml-auto h-8 w-40 animate-pulse rounded-full bg-surface" />
              }
            >
              <HeaderBalance />
            </Suspense>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">
          {children}
        </main>

        <footer className="border-t border-line py-8">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-muted sm:flex-row">
            <p>
              <span className="font-display font-bold text-gold">Фишка</span> ·
              анализ покерных раздач
            </p>
            <p>Учебный проект по техасскому холдему.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
