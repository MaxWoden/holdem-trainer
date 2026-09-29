import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-20 text-center">
      <p className="font-display text-6xl font-bold text-gold">404</p>
      <p className="mt-4 text-muted">Такой страницы нет. Ставка не сыграла.</p>
      <Link
        href="/"
        className="mt-8 inline-block rounded-full border border-line px-6 py-2 text-sm transition-colors hover:border-gold hover:text-gold"
      >
        На главную
      </Link>
    </div>
  );
}
