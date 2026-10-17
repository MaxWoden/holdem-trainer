// Включено ли в системе «уменьшить движение». Тогда игры не ждут окончания
// анимаций и сразу показывают результат. Только для браузера.
export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
