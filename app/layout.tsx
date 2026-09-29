import type { Metadata } from "next";
import Link from "next/link";
import { Inter, Unbounded } from "next/font/google";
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
    default: "Фишка — казино на виртуальной валюте",
    template: "%s · Фишка",
  },
  description: "Учебный проект: игры на виртуальные фишки, без реальных денег.",
};

const navItems = [
  { href: "/games", label: "Игры" },
  { href: "/leaderboard", label: "Рейтинг" },
  { href: "/profile", label: "Профиль" },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className={`${inter.variable} ${unbounded.variable}`}>
      <body className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-10 border-b border-line bg-bg/80 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-4">
            <Link href="/" className="font-display text-xl font-bold text-gold">
              Фишка
            </Link>

            <nav className="flex gap-6 text-sm text-muted">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="transition-colors hover:text-ink"
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            {/* Пока мок. Позже баланс придёт из данных игрока. */}
            <div className="ml-auto rounded-full border border-gold/40 bg-surface px-4 py-1.5 text-sm">
              <span className="text-muted">Баланс: </span>
              <span className="font-semibold text-gold">1 000 фишек</span>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">
          {children}
        </main>

        <footer className="border-t border-line py-6 text-center text-xs text-muted">
          Виртуальная валюта. Никаких реальных денег, только учебный проект.
        </footer>
      </body>
    </html>
  );
}
