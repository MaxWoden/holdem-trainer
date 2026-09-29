import { notFound } from "next/navigation";
import Link from "next/link";
import { slotVariants, getSlotVariant } from "@/lib/slot-variants";
import { SlotMachine } from "@/components/games/slots/SlotMachine";

export async function generateStaticParams() {
  return slotVariants.map((variant) => ({ theme: variant.id }));
}

export default async function SlotThemePage({
  params,
}: {
  params: Promise<{ theme: string }>;
}) {
  const { theme } = await params;
  const variant = getSlotVariant(theme);

  if (!variant) notFound();

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/games/lucky-sevens"
          className="text-sm text-muted hover:text-ink"
        >
          ← Выбор темы
        </Link>
        <h1 className="mt-2 font-display text-3xl font-bold">
          {variant.icon} {variant.name}
        </h1>
      </div>

      <SlotMachine variant={variant} />
    </div>
  );
}
