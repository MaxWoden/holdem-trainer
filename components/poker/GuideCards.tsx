
const suits: Record<string, string> = { h: "♥", d: "♦", c: "♣", s: "♠" };

export function GuideCards({ cards, fan = false }: { cards: string[]; fan?: boolean }) {
  return <span className={fan ? "guide-fan" : "guide-cards"} aria-label="Карты">
    {/* Static card artwork is shared by the Next and Vite clients. */}
    {cards.map(card => <img key={card} src={`/cards/${card.toUpperCase().replace("T","0")}.png`}
      width={226} height={314} alt={(card[0] === "T" ? "10" : card[0]) + suits[card[1]]} />)}
  </span>;
}
