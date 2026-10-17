"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "./nav-items";

// Клиентский, потому что подсвечивает текущий раздел: адрес знает только
// роутер в браузере (usePathname).
export function NavLinks() {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 overflow-x-auto text-sm">
      {NAV_ITEMS.map((item) => {
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap rounded-full px-3 py-1.5 transition-colors ${
              active ? "bg-gold/10 text-gold" : "text-muted hover:text-ink"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

// Те же ссылки без подсветки — запасной вариант, пока навигация не готова.
export function NavLinksFallback() {
  return (
    <nav className="flex gap-1 overflow-x-auto text-sm">
      {NAV_ITEMS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="whitespace-nowrap rounded-full px-3 py-1.5 text-muted"
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
