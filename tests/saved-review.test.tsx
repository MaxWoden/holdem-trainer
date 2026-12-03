import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { AnalysisPage, DetailPage, HistoryPage } from "@/frontend/src/pages/PokerPages";
import { authenticatedRequest, request } from "@/frontend/src/session";

vi.mock("@/frontend/src/session", () => ({ authenticatedRequest: vi.fn(), request: vi.fn() }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });

it("opens the same saved duel from history twice with its recorded board", async () => {
  const deal = {
    id: "saved", duelId: "duel", duelOutcome: "HOST", createdAt: "2026-12-01T10:00:00Z",
    player1: ["Ah","Kh"], player2: ["Qc","Qd"], flop: ["2h","7h","Js"], runout: ["5s","9c"],
    player1Wins: 500, player2Wins: 490, ties: 0, hands: { player1: null, player2: null },
  };
  vi.mocked(authenticatedRequest).mockImplementation(async path =>
    Response.json(path === "/poker/history" ? [deal] : deal));
  const hand = { label: "Пара", cards: [...deal.player1, ...deal.flop], comparisonRanks: [] };
  vi.mocked(request).mockImplementation(async () => Response.json({
    total: 990, hands: { player1: hand, player2: hand }, probabilities: { player1Win: 0.5, player2Win: 0.5, tie: 0 },
  }));
  render(<MemoryRouter initialEntries={["/poker-history"]}>
    <Link to="/poker-history">История</Link>
    <Routes>
      <Route path="/poker-history" element={<HistoryPage/>} />
      <Route path="/history/:id" element={<DetailPage/>}/>
      <Route path="/poker-analysis" element={<AnalysisPage/>}/>
    </Routes>
  </MemoryRouter>);
  for (let visit = 0; visit < 2; visit++) {
    fireEvent.click(await screen.findByRole("article"));
    fireEvent.click(await screen.findByText("Открыть в анализаторе"));
    await screen.findByText("Открыть тёрн");
    expect(screen.getAllByRole<HTMLSelectElement>("combobox").map(el => el.value)).toEqual([...deal.player1,...deal.player2,...deal.flop]);
    fireEvent.click(screen.getByText("Открыть тёрн"));
    fireEvent.click(await screen.findByText("Открыть ривер"));
    expect(screen.getByLabelText<HTMLSelectElement>("Ривер, карта 4").value).toBe("5s");
    expect(screen.getByLabelText<HTMLSelectElement>("Ривер, карта 5").value).toBe("9c");
    fireEvent.click(screen.getByText("Раздать случайно"));
    fireEvent.click(screen.getByText("История"));
  }
});
