import type { ComponentType, ReactNode } from "react";
import { GuideCards } from "@/components/poker/GuideCards";
import { flushDrawExample } from "@/lib/poker-example";

const steps = [
  ["Префлоп","Каждый получает две личные карты. В классическом холдеме два игрока вносят обязательные ставки — малый и большой блайнды. Начинается первый круг торговли."],
  ["Флоп","На стол открывают три общие карты. Уже можно составить первую пятёрку."],
  ["Тёрн","Открывают четвёртую общую карту. Теперь есть шесть доступных карт, из которых выбирают лучшие пять."],
  ["Ривер","Открывают последнюю, пятую общую карту. В классической игре проходит последний круг торговли."],
  ["Вскрытие","Оставшиеся игроки сравнивают лучшие пятёрки. При полном равенстве банк делят. Если все соперники спасовали раньше, последний игрок забирает банк без сравнения карт."],
];
const glossary = [
  ["Рука","Стартовая рука — две личные карты. Сила руки определяется лучшей пятёркой, которую они могут составить с бордом."],
  ["Борд","Все открытые общие карты в центре стола."],
  ["Банк","Сумма фишек, внесённых участниками в текущую раздачу."],
  ["Кикер","Дополнительная карта для сравнения равных комбинаций. При одинаковой паре дам первым сравнивают самого старшего кикера."],
  ["Дро","Незавершённая комбинация. Четыре червы дают флеш-дро: пятая черва соберёт флеш."],
];
export default function GuidePage({ Link }: { Link: ComponentType<{ href: string; className?: string; children: ReactNode }> }) {
  return <>
    <header className="guide-hero"><div><h1>Как играть в техасский холдем</h1><p>У каждого игрока две личные карты, а на столе появятся пять общих. Цель на вскрытии — собрать сильнейшую пятёрку. В неё могут войти обе личные карты, одна или только карты стола.</p></div><GuideCards fan cards={["Js","Qh","As"]}/></header>
    <nav className="guide-nav" aria-label="Разделы справочника"><a href="#round">Ход раздачи</a><a href="#duel">Учебная дуэль</a><Link href="/poker-guide/hands">Комбинации →</Link><a href="#terms">Словарь</a><a href="#exercise">Упражнение</a></nav>
    <section id="round" className="guide-section"><h2>От двух карт до вскрытия</h2><ol className="guide-steps">{steps.map(([title,text])=><li key={title}><strong>{title}</strong><span>{text}</span></li>)}</ol>
    <p className="mt-4 text-muted">В кругах торговли можно пропустить ход (чек), если перед тобой нет ставки, уравнять чужую ставку (колл), сделать или повысить ставку либо спасовать.</p></section>
    <section id="duel" className="guide-section"><h2>Как устроена учебная дуэль</h2><p className="mb-4">Посадка — 50 фишек. Дилер вносит малый блайнд 1, соперник — большой блайнд 2. На префлопе первым ходит дилер.</p><div className="guide-grid">
    <div className="guide-tile"><h3>Круг торговли</h3><p>Уравняй ставку, повысь её или спасуй. Если доплачивать нечего, можно объявить чек. После колла малого блайнда большой блайнд ещё может повысить.</p></div>
    <div className="guide-tile"><h3>Общие карты</h3><p>После закрытия торговли открывают флоп, затем тёрн и ривер. На этих улицах первым действует соперник дилера. Пас завершает раздачу сразу; после последнего круга руки сравнивают на вскрытии.</p></div></div><Link className="guide-cta" href="/duels">Перейти к дуэлям</Link></section>
    <section className="guide-section"><h2>Какая комбинация сильнее?</h2><p>Флеш старше стрита, а фулл-хаус старше флеша. Если категории совпали, сравнивают достоинства карт.</p><Link className="mt-3 inline-block" href="/poker-guide/hands">Посмотреть все комбинации с примерами →</Link></section>
    <section id="terms" className="guide-section"><h2>Словарь стола</h2><dl>{glossary.map(([term,meaning])=><div key={term}><dt>{term}</dt><dd>{meaning}</dd></div>)}</dl></section>
    <section id="exercise" className="guide-section guide-tile guide-exercise"><h2>Упражнение: пара против флеш-дро</h2>
    <div className="mt-4 flex flex-wrap gap-x-8">{[["Игрок 1",flushDrawExample.slice(0,2)],["Игрок 2",flushDrawExample.slice(2,4)],["Флоп",flushDrawExample.slice(4)]].map(([label,cards])=><div key={String(label)} className="min-w-28"><strong>{String(label)}</strong><GuideCards cards={cards as string[]}/></div>)}</div>
    <p>Кто впереди сейчас? Какая масть на тёрне даст первому игроку флеш?</p><details className="mt-3"><summary className="cursor-pointer text-gold">Проверить ответ</summary><p className="mt-2">У второго игрока пара дам, у первого пока старшая карта — туз. Любая оставшаяся черва на тёрне соберёт первому игроку флеш. Открой пример и посмотри, как изменятся шансы.</p></details><Link className="guide-cta" href="/poker-analysis?example=flush-draw">Попробовать на столе</Link></section>
  </>;
}
