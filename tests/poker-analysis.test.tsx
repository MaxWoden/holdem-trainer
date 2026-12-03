import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AnalysisSession } from "@/components/poker/AnalysisSession";
import type { AnalysisProps } from "@/components/poker/AnalysisSession";
import type { OddsResult } from "@/lib/poker-analysis";
const calculateOdds = vi.fn<(cards:string[]) => Promise<OddsResult>>();
function PokerAnalysis(props:AnalysisProps) {
  return <AnalysisSession {...props} calculateOdds={calculateOdds} saveAnalysis={vi.fn()} guideLink={null}/>;
}
const flop = ["Ah", "Kh", "Qc", "Qd", "2h", "7h", "Js"];
const hand = { label: "Тестовая комбинация", cards: flop.slice(0, 5), comparisonRanks: [] };
const result = {
  total: 990, counts: { player1Wins: 495, player2Wins: 495, ties: 0 },
  probabilities: { player1Win: 0.5, player2Win: 0.5, tie: 0 }, hands: { player1: hand, player2: hand },
};

afterEach(() => { cleanup(); vi.resetAllMocks(); });

it("opens the recorded turn and river and restores the original flop on restart", async () => {
  vi.mocked(calculateOdds).mockResolvedValue(result);
  render(<PokerAnalysis initialCards={flop} runout={["5s", "9c"]} restartable />);
  fireEvent.click(await screen.findByRole("button", { name: "Открыть тёрн" }));
  expect(screen.getByLabelText<HTMLSelectElement>("Тёрн, карта 4").value).toBe("5s");
  fireEvent.click(await screen.findByRole("button", { name: "Открыть ривер" }));
  expect(screen.getByLabelText<HTMLSelectElement>("Ривер, карта 5").value).toBe("9c");
  fireEvent.click(screen.getByRole("button", { name: "Начать разбор заново" }));
  await screen.findByRole("button", { name: "Открыть тёрн" });
  expect(screen.getAllByRole<HTMLSelectElement>("combobox").map(field => field.value)).toEqual(flop);
  expect(calculateOdds).toHaveBeenLastCalledWith(flop);
});

it("shows a calculation error and retries the same cards", async () => {
  vi.mocked(calculateOdds).mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(result);
  render(<PokerAnalysis initialCards={flop} />);
  expect((await screen.findByRole("alert")).textContent).toContain("Не удалось рассчитать");
  fireEvent.click(screen.getByRole("button", { name: "Повторить расчёт" }));
  await screen.findByText("Проверено вариантов — 990");
  expect(screen.queryByRole("alert")).toBeNull();
  expect(vi.mocked(calculateOdds).mock.calls).toEqual([[flop], [flop]]);
});
