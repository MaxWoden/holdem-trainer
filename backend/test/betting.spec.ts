import { expect, it } from "@jest/globals";
import { options, play, startBetting } from "../src/duels/betting.js";

const cards = ["2c","3c","4d","5d","As","Ks","Qs","Js","Ts"];
const table = {cards,hostStack:49,guestStack:48,bank:3};

it("uses the pot after calling for presets and enforces the last full raise", () => {
  const b = startBetting("HOST");
  expect(options(b,table)).toMatchObject({call:1,raiseTo:4,halfPotTo:4,potTo:6,maxTo:50});
  for (const value of [3, 4.5, 51, null]) {
    expect(() => play(b,table,"HOST","RAISE",0,value)).toThrow();
  }
  const raised = play(b,table,"HOST","RAISE",0,12);
  expect(options(b,{...table,...raised})).toMatchObject({call:10,raiseTo:22});
  expect(() => play(b,{...table,...raised},"GUEST","RAISE",1,21)).toThrow();
  const called = play(b,{...table,...raised},"GUEST","CALL",1);
  expect(b.boardSize).toBe(3);
  expect(b.lastRaise).toBe(2);
  expect(called.bank).toBe(24);
});

it("waits for a response to an all-in and returns the unmatched chips on a short call", () => {
  const b = startBetting("HOST");
  const short = {...table,guestStack:18};
  const raised = play(b,short,"HOST","RAISE",0,50);
  expect(raised.outcome).toBeNull();
  expect(b.boardSize).toBe(0);
  const next = {...short,...raised};
  expect(options(b,next)).toMatchObject({call:18,raiseTo:null});
  const result = play(b,next,"GUEST","CALL",1);
  expect(b.finalPot).toBe(40);
  expect(result).toMatchObject({hostStack:50,guestStack:20,outcome:"TIE",bank:0});
});

it("returns an uncalled all-in on a fold without revealing the board", () => {
  const b = startBetting("HOST");
  const raised = play(b,table,"HOST","RAISE",0,50);
  const result = play(b,{...table,...raised},"GUEST","FOLD",1);
  expect(b).toMatchObject({finalPot:4,boardSize:0,showdown:false});
  expect(result).toMatchObject({hostStack:52,guestStack:48,bank:0,outcome:"HOST"});
});
