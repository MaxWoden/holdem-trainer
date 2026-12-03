import type { ComponentType, ReactNode } from "react";
import { GuideCards } from "@/components/poker/GuideCards";

const hands = [
  {name:"Стрит-флеш", text:"Пять карт одной масти подряд. Самый старший вариант, от десятки до туза, называют роял-флешем.", cards:["5h","6h","7h","8h","9h"]},
  {name:"Каре", text:"Четыре карты одного достоинства. Пятая карта служит кикером.", cards:["Qs","Qh","Qd","Qc","2s"]},
  {name:"Фулл-хаус", text:"Тройка и пара. При сравнении двух фулл-хаусов сначала смотрят на достоинство тройки.", cards:["7s","7h","7d","Kc","Ks"]},
  {name:"Флеш", text:"Пять карт одной масти. При равенстве сравнивают карты по очереди, начиная со старшей.", cards:["Ad","Jd","8d","5d","2d"]},
  {name:"Стрит", text:"Пять достоинств подряд. Туз может быть старшим в 10–J–Q–K–A или младшим в A–2–3–4–5.", cards:["5c","6h","7d","8s","9c"]},
  {name:"Тройка", text:"Три карты одного достоинства. При равной тройке сравнивают два кикера.", cards:["8s","8h","8d","Kc","2s"]},
  {name:"Две пары", text:"Две разные пары. Сначала сравнивают старшую пару, затем младшую, затем кикер.", cards:["As","Ah","6d","6c","Qs"]},
  {name:"Пара", text:"Две карты одного достоинства. При одинаковых парах исход решают три кикера по старшинству.", cards:["Js","Jh","9d","5c","2s"]},
  {name:"Старшая карта", text:"Пять разномастных по составу карт без пары и без стрита. Сравнение начинается с самой высокой карты.", cards:["As","Jh","8d","5c","2s"]},
];
export default function HandsPage({ Link }: { Link: ComponentType<{ href: string; className?: string; children: ReactNode }> }) {
  return <><header className="guide-hero"><div><h1>Покерные комбинации</h1><p>Девять комбинаций по силе, от стрит-флеша до старшей карты. Каждая иллюстрация показывает полную пятёрку.</p></div><GuideCards fan cards={["Qh","Kh","Ah"]}/></header>
    <nav className="guide-nav" aria-label="Справочник"><Link href="/poker-guide">← Правила холдема</Link><Link href="/poker-guide#exercise">Упражнение на флопе →</Link></nav>
    <ol className="guide-grid">{hands.map((hand,i)=><li className="guide-tile" key={hand.name}><h2><span className="mr-3 text-sm text-gold">{i+1}</span>{hand.name}</h2><GuideCards cards={hand.cards}/><p>{hand.text}</p></li>)}</ol>
    <section className="guide-section"><h2>Если пятёрки совпали</h2><p className="mt-2">Масти равны по силе. Если лучшие пять карт обоих игроков равны по достоинству и комбинации, банк делится. Например, при роял-флеше на борде оба играют картами стола.</p><Link className="guide-cta" href="/poker-analysis">Открыть анализатор</Link></section></>;
}
