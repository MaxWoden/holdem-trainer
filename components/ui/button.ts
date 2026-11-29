// Единые стили кнопок. Это функция, а не компонент: её можно применить
// и к <button>, и к <Link>, и к SubmitButton — разметка разная, вид один.

type Variant = "primary" | "outline" | "ghost";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 cursor-pointer rounded-full font-semibold transition-all duration-200 " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-bg " +
  "disabled:pointer-events-none disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary:
    "bg-gradient-to-b from-gold-strong to-gold text-bg shadow-[0_8px_24px_-8px_rgb(233_185_73_/_0.6)] hover:brightness-110 active:translate-y-px",
  outline: "border border-gold/50 text-gold hover:border-gold hover:bg-gold/10",
  ghost: "border border-transparent text-ink/80 hover:border-line hover:bg-surface-2 hover:text-ink",
};

const sizes: Record<Size, string> = {
  sm: "px-4 py-1.5 text-sm",
  md: "px-6 py-2.5 text-sm",
  lg: "px-10 py-3.5 font-display text-base",
};

export function buttonClass({
  variant = "primary",
  size = "md",
  className = "",
}: { variant?: Variant; size?: Size; className?: string } = {}) {
  return `${base} ${variants[variant]} ${sizes[size]} ${className}`;
}
