import "reflect-metadata";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, it } from "@jest/globals";
import type { INestApplication } from "@nestjs/common";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { getTestDatabaseUrl } from "./support/test-database.js";

let app: INestApplication;
let prisma: PrismaService;
let url: string;
const ids: string[] = [];
const tokens: string[] = [];

beforeAll(async () => {
  process.env.DATABASE_URL = getTestDatabaseUrl();
  process.env.JWT_SECRET = randomUUID();
  await import("@nestjs/core");
  const { createApp } = await import("../src/create-app.js");
  const { JwtService } = await import("@nestjs/jwt");
  app = await createApp({ logger: false, abortOnError: false });
  await app.listen(0, "127.0.0.1");
  url = await app.getUrl();
  prisma = app.get(PrismaService);
  for (const name of ["Host", "Guest A", "Guest B"]) {
    const user = await prisma.user.create({ data: { name, wallet:{create:{balanceCents:1000}} } });
    ids.push(user.id);
    tokens.push(app.get(JwtService).sign({ sub: user.id }));
  }
});

afterAll(async () => {
  try {
    if (ids.length) {
      await prisma.pokerAnalysis.deleteMany({where: {userId: {in: ids}}});
      await prisma.duel.deleteMany({ where: { hostId: { in: ids } } });
      await prisma.wallet.deleteMany({ where: { userId: { in: ids } } });
      await prisma.user.deleteMany({ where: { id: { in: ids } } });
    }
  } finally {
    await app?.close();
    await prisma?.$disconnect();
  }
});

it("reserves one guest seat even when two users join concurrently", async () => {
  function request(path: string, token: string, method = "GET") {
    return fetch(url + path, { method, headers: { Authorization: "Bearer " + token } });
  }
  expect((await fetch(url + "/duels", { method: "POST" })).status).toBe(401);
  const created = await request("/duels", tokens[0], "POST");
  expect(created.status).toBe(201);
  const room = await created.json() as { id: string };
  const path = "/duels/" + room.id;
  const join = (token: string) => request(path + "/join", token, "POST");
  expect(await (await join(tokens[0])).json()).toMatchObject({ host: { id: ids[0] }, guest: null });
  const attempts = await Promise.all(tokens.slice(1).map(join));
  expect(attempts.map(r => r.status).sort()).toEqual([200, 409]);
  const winner = attempts.findIndex(r => r.ok) + 1;
  const loser = winner === 1 ? 2 : 1;
  const expected = { id: room.id, host: { id: ids[0] }, guest: { id: ids[winner] } };
  expect(await (await join(tokens[winner])).json()).toMatchObject(expected);
  for (const index of [0, winner]) {
    expect(await (await request(path, tokens[index])).json()).toMatchObject(expected);
  }
  expect((await request(path, tokens[loser])).status).toBe(404);
});

it("delivers private flops and settles concurrent decisions once", async () => {
  function request(path: string, seat: number, method = "GET", decision?: string, street = 3) {
    return fetch(url + path, {method, headers: {
      Authorization: "Bearer " + tokens[seat], "Content-Type": "application/json",
    }, body: decision ? JSON.stringify({decision, street}) : undefined});
  }
  for (const [host, guest, expected] of [
    ["FOLD", "FOLD", "REFUND"], ["CONTINUE", "FOLD", "HOST"],
    ["FOLD", "CONTINUE", "GUEST"], ["CONTINUE", "CONTINUE", "TIE"],
  ]) {
    // A pre-existing tutorial room keeps its simultaneous-choice rules.
    const {id} = await prisma.duel.create({data:{hostId:ids[0]}});
    const path = "/duels/" + id;
    const reviewPath = "/poker/duels/" + id + "/review";
    expect((await request(reviewPath, 0)).status).toBe(404);
    const b = await (await request(path + "/join", 1, "POST")).json();
    const a = await (await request(path, 0)).json();
    expect(new Set([...a.hand, ...b.hand, ...a.board]).size).toBe(7);
    expect(a.board).toEqual(b.board);
    expect(a.result).toBeNull();
    expect(JSON.stringify(a)).not.toContain('"' + b.hand[0] + '"');
    expect(await (await request(path + "/join", 0, "POST")).json()).toEqual(a);
    if (expected === "TIE") {
      await prisma.duel.update({where:{id}, data:{cards:["2c","3c","4d","5d","As","Ks","Qs","Js","Ts"]}});
      for (const street of [3,4,5]) {
        const before = await (await request(path, 0)).json();
        expect(before.board).toHaveLength(street);
        expect(before.combination).toBeTruthy();
        expect(before.result).toBeNull();
        const responses = await Promise.all([request(path + "/decision", 0, "POST", host, street), request(path + "/decision", 1, "POST", guest, street)]);
        expect(responses.map(r => r.status)).toEqual([200,200]);
        if (street < 5) expect((await request(path + "/decision", 0, "POST", host, street)).status).toBe(409);
      }
    } else {
      const abort = new AbortController();
      try {
        const sse = await fetch(url + path + "/stream", {headers:{Authorization:"Bearer " + tokens[1]},signal:abort.signal});
        expect(sse.headers.get("content-type")).toContain("text/event-stream");
        const reader = sse.body!.getReader();
        async function refreshEvent() {
          let data = "";
          while (!data.includes("data: refresh")) {
            const chunk = await reader.read();
            if (chunk.done) throw new Error("Stream ended");
            data += new TextDecoder().decode(chunk.value);
          }
        }
        await refreshEvent();
        expect((await request(path + "/decision", 0, "POST", host)).status).toBe(200);
        await refreshEvent();
      } finally { abort.abort(); }
      const hidden = await (await request(path, 1)).json();
      expect(hidden).toMatchObject({opponentReady:true,decision:null,result:null,board:b.board});
      expect((await request(path + "/decision", 1, "POST", guest)).status).toBe(200);
    }
    const final = await (await request(path, 0)).json();
    expect(final.result.outcome).toBe(expected);
    if (expected === "TIE") expect(final.result.pot).toBe(8);
    expect((await request(reviewPath, 2)).status).toBe(404);
    for (const seat of [0, 1]) {
      const review = await (await request(reviewPath, seat)).json();
      expect(review).toMatchObject({ player1: final.hand, player2: final.result.opponentHand,
        flop: final.board.slice(0, 3), duelOutcome: expected, yourPlayer: seat + 1 });
      const saved = await request(reviewPath, seat, "POST");
      expect(saved.status).toBe(201);
      const {id: record} = await saved.json();
      const historyPath = "/poker/history/" + record;
      const detail = await (await request(historyPath, seat)).json();
      expect(review.runout).toEqual(final.board.slice(3));
      expect(detail).toMatchObject({ flop: review.flop, runout: final.board.slice(3), duelOutcome: expected });
      expect(detail.player1Wins + detail.player2Wins + detail.ties).toBe(990);
      expect((await request(historyPath, 1 - seat)).status).toBe(404);
    }
    expect(final.result.hostPayout + final.result.guestPayout).toBe(final.result.pot);
    expect(final.board.length).toBe(expected === "TIE" ? 5 : 3);
    expect(await (await request(path + "/decision", 0, "POST", host, final.street)).json()).toEqual(final);
    expect((await request(path + "/decision", 0, "POST", host === "FOLD" ? "CONTINUE" : "FOLD")).status).toBe(409);
  }
});

it("buys in once, refunds once and pays out the settled stacks", async () => {
  const post = (path: string, seat: number, decision?: string, key?: string) =>
    fetch(url + path, {method:"POST", headers:{
      Authorization:"Bearer " + tokens[seat], "Content-Type":"application/json",
      ...(key && {"Idempotency-Key":key}),
    },body:decision ? JSON.stringify({decision,revision:0}) : undefined});
  async function balance(i: number) {
    return (await prisma.wallet.findUniqueOrThrow({where:{userId:ids[i]}})).balanceCents;
  }
  const initial = await Promise.all([balance(0),balance(1)]);
  const key = randomUUID();
  await Promise.all([post("/duels",0,undefined,key),post("/duels",0,undefined,key)]);
  expect(await balance(0)).toBe(initial[0]-50);
  const cancelled = "/duels/" + key;
  await Promise.all([post(cancelled+"/leave",0),post(cancelled+"/leave",0)]);
  expect(await balance(0)).toBe(initial[0]);
  expect((await post(cancelled+"/join",1)).status).toBe(409);
  const {id} = await (await post("/duels",0)).json();
  const path = "/duels/" + id;
  await prisma.wallet.update({where:{userId:ids[1]},data:{balanceCents:49}});
  expect((await post(path+"/join",1)).status).toBe(400);
  expect((await prisma.duel.findUniqueOrThrow({where:{id}})).guestId).toBeNull();
  await prisma.wallet.update({where:{userId:ids[1]},data:{balanceCents:initial[1]}});
  await Promise.all([post(path+"/join",1),post(path+"/join",1)]);
  expect(await balance(1)).toBe(initial[1]-50);
  expect((await post(path+"/leave",0)).status).toBe(409);
  const state = await (await fetch(url+path,{headers:{Authorization:"Bearer "+tokens[0]}})).json();
  const dealer = state.betting.dealer === "HOST" ? 0 : 1;
  const big = 1 - dealer;
  expect(state.board).toHaveLength(0);
  expect(state.visibleBank).toBe(3);
  expect((await post(path+"/decision",big,"CHECK")).status).toBe(409);
  const end = await (await post(path+"/decision",dealer,"FOLD")).json();
  expect(end.result.opponentHand).toEqual([]);
  const delta = dealer === 0 ? -1 : 1;
  const settled = await prisma.duel.findUniqueOrThrow({where:{id}});
  expect([settled.hostStack,settled.guestStack,settled.bank]).toEqual([50+delta,50-delta,0]);
  expect((await post(path+"/leave",0)).status).toBe(200);
  expect(await Promise.all([balance(0),balance(1)])).toEqual([initial[0]+delta,initial[1]-delta]);
  await Promise.all([post(path+"/leave",1),post(path+"/leave",0)]);
  expect(await Promise.all([balance(0),balance(1)])).toEqual([initial[0]+delta,initial[1]-delta]);
});

it("lets the big blind raise after a limp and deals each street after betting closes", async () => {
  const post = (path: string, seat: number, decision?: string, revision?: number) =>
    fetch(url + path, {method:"POST",headers:{Authorization:"Bearer "+tokens[seat],"Content-Type":"application/json"},
      body: decision ? JSON.stringify({decision,revision}) : undefined});
  let previousDealer = -1;
  for (let round=0; round<2; round++) {
    const {id} = await (await post("/duels",0)).json();
    const path = "/duels/"+id;
    let state = await (await post(path+"/join",1)).json();
    const dealer = state.betting.dealer === "HOST" ? 0 : 1;
    const big = 1-dealer;
    if (round) expect(dealer).not.toBe(previousDealer);
    previousDealer = dealer;
    const act = async (seat:number,choice:string) => {
      const response = await post(path+"/decision",seat,choice,state.betting.revision);
      expect(response.status).toBe(200);
      state = await response.json();
    };
    expect(state.visibleBank).toBe(3);
    await act(dealer,"CALL");
    expect(state.board).toHaveLength(0);
    await act(big,"RAISE");
    expect(state.betting.call).toBe(2);
    await act(dealer,"CALL");
    expect(state.visibleBank).toBe(8);
    for(const n of [3,4,5]) {
      expect(state.board).toHaveLength(n);
      expect(state.betting.actor).not.toBe(state.betting.dealer);
      const old = state.betting.revision;
      await act(big,"CHECK");
      expect((await post(path+"/decision",dealer,"CHECK",old)).status).toBe(409);
      await act(dealer,"CHECK");
    }
    expect(state.result.pot).toBe(8);
    expect(state.result.opponentHand).toHaveLength(2);
    const stored = await prisma.duel.findUniqueOrThrow({where:{id}});
    expect(stored.hostStack+stored.guestStack+stored.bank).toBe(100);
  }
});

it("saves only visible flop cards and starts one rematch at the same table", async () => {
  const request = (path:string, seat:number, method="GET", body?:Record<string,unknown>) =>
    fetch(url+path,{method,headers:{Authorization:"Bearer "+tokens[seat],"Content-Type":"application/json"},body:body && JSON.stringify(body)});
  const {id} = await (await request("/duels",0,"POST")).json();
  const path = "/duels/"+id;
  let room = await (await request(path+"/join",1,"POST")).json();
  const dealer = room.betting.dealer;
  const act = async (decision:string) => {
    const response = await request(path+"/decision",room.betting.actor==="HOST" ? 0:1,"POST",{decision,revision:room.betting.revision});
    expect(response.status).toBe(200);
    room = await response.json();
  };
  await act("CALL"); await act("CHECK"); await act("FOLD");
  expect(room.board).toHaveLength(3);
  const save = "/poker/duels/"+id+"/review";
  const records = await Promise.all([0,0,1].map(async seat => (await request(save,seat,"POST")).json()));
  expect(records[0].id).toBe(records[1].id);
  expect(records[0].id).not.toBe(records[2].id);
  for (const seat of [0,1]) {
    const entry = await (await request("/poker/history/"+records[seat*2].id,seat)).json();
    expect(entry.flop).toEqual(room.board);
    expect(entry[seat ? "player1":"player2"]).toEqual([]);
    expect(entry[seat ? "player2":"player1"]).toHaveLength(2);
  }
  await request(path+"/ready",0,"POST");
  expect(await (await request(path,1)).json()).toMatchObject({otherReady:true,nextId:null});
  await Promise.all([1,1].map(seat=>request(path+"/ready",seat,"POST")));
  const next = await (await request(path,0)).json();
  expect(next.id).not.toBe(id);
  expect(next.tableId).toBe(id);
  expect(next.betting.dealer).not.toBe(dealer);
  expect(next.stack+next.otherStack+next.visibleBank).toBe(100);
  expect(next.visibleBank).toBe(3);
  expect(await prisma.duel.count({where:{tableId:id}})).toBe(1);
  expect((await request(path+"/leave",0,"POST")).status).toBe(409);
});
