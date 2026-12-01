import "reflect-metadata";
import { expect, it } from "@jest/globals";
import { BadRequestException } from "@nestjs/common";
import { PokerService } from "../src/poker/poker.module.js";

const poker = new PokerService();
const flop = { player1: ["Ah", "Kh"], player2: ["2c", "2d"], flop: ["Qh", "Jh", "Th"] };

it("counts every possible board once when a royal flush already guarantees victory", () => {
  for (const [extra, total] of [[{}, 990], [{ turn: "5s" }, 44], [{ turn: "5s", river: "9c" }, 1]] as const) {
    expect(poker.odds({ ...flop, ...extra })).toMatchObject({
      total, counts: { player1Wins: total, player2Wins: 0, ties: 0 },
      probabilities: { player1Win: 1, player2Win: 0, tie: 0 },
    });
  }
});

it("splits a royal flush on the board and highlights only shared cards", () => {
  const board = ["Ah", "Kh", "Qh", "Jh", "Th"];
  const result = poker.odds({ player1: ["2c", "2d"], player2: ["As", "Ac"], flop: board.slice(0, 3), turn: board[3], river: board[4] });
  expect(result.probabilities).toEqual({ player1Win: 0, player2Win: 0, tie: 1 });
  expect(result.hands.player1.cards).toEqual(board);
  expect(result.hands.player2.cards).toEqual(board);
});

it.each([{ turn: "Ah" }, { river: "9c" }, { player1: ["1h", "Kh"] }])("rejects an invalid deal %j", extra => {
  expect(() => poker.odds({ ...flop, ...extra })).toThrow(BadRequestException);
});
