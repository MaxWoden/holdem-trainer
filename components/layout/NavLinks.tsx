import { Link, useLocation } from "react-router-dom";
import { NAV_ITEMS } from "./nav-items";

// Клиентский, потому что подсвечивает текущий раздел: адрес знает только
// роутер в браузере (usePathname).
export function NavLinks({ manager }: { manager: boolean }) {
  const pathname = useLocation().pathname;

  return (
    <nav className="flex gap-1 overflow-x-auto text-sm">
      {NAV_ITEMS.filter(item => manager || item.href === "/leaderboard" || item.href === "/duels" || item.href.startsWith("/poker-")).map((item) => {
        const active =
          (item.href === "/poker-history" && pathname.startsWith("/history/")) || pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            to={item.href}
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

