import Image from "next/image";

const suits: Record<string, string> = { h: "♥", d: "♦", c: "♣", s: "♠" };

export function GuideCards({ cards, fan = false }: { cards: string[]; fan?: boolean }) {
  return <span className={fan ? "guide-fan" : "guide-cards"} aria-label="Карты">
    {cards.map(card => <Image key={card} src={`/cards/${card.toUpperCase().replace("T","0")}.png`}
      width={226} height={314} unoptimized alt={(card[0] === "T" ? "10" : card[0]) + suits[card[1]]} />)}
  </span>;
}
