import { Controller, Get, Header, NotFoundException, Param, ParseUUIDPipe, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import { RolesGuard } from "../auth/roles.guard.js";
import { Roles } from "../auth/roles.decorator.js";
import type { Prisma } from "../generated/prisma/client.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { bettingSchema } from "../duels/betting.js";

const player = { select: { id: true, name: true } };
const include = { host: player, guest: player } as const;
const active: Prisma.DuelWhereInput = {
  nextId: null, hostLeft: false, guestLeft: false,
  OR: [{ outcome: null }, { buyIn: { gt: 0 } }],
};

function publicRound(room: Prisma.DuelGetPayload<{ include: typeof include }>) {
  const betting = room.betting ? bettingSchema.parse(room.betting) : null;
  const legacyShowdown = room.hostDecision === "CONTINUE" && room.guestDecision === "CONTINUE";
  const size = betting?.boardSize ?? (legacyShowdown ? 5 : room.street);
  const board = room.guest ? room.cards.slice(4, 4 + size) : [];
  const openingPot = room.guest ? 2 + 2 * (room.street - 3) : 0;
  const pot = betting ? (room.outcome ? betting.finalPot : room.bank) : openingPot +
    (room.outcome ? Number(room.hostDecision === "CONTINUE") + Number(room.guestDecision === "CONTINUE") : 0);
  return {
    id: room.id, tableId: room.tableId ?? room.id, host: room.host, guest: room.guest,
    date: room.startedAt ?? room.createdAt, board, pot, outcome: room.outcome,
    hostStack: room.hostStack, guestStack: room.guestStack,
    actor: betting && !room.outcome ? (betting.actor === "HOST" ? room.host.name : room.guest?.name) : null,
    status: !room.guest ? "Ожидает соперника" : room.outcome ? "Между раздачами" : "Идёт раздача",
  };
}

@Controller("admin")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("MANAGER", "ADMIN")
export class AdminDuelsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get("tables")
  @Header("Cache-Control", "private, no-store")
  async tables() {
    return (await this.prisma.duel.findMany({ where: active, include, orderBy: { createdAt: "desc" } })).map(publicRound);
  }

  @Get("tables/:id")
  async table(@Param("id", ParseUUIDPipe) id: string) {
    const room = await this.prisma.duel.findFirst({ where: { AND: [active, { OR: [{ id }, { tableId: id }] }] }, include });
    if (!room) throw new NotFoundException();
    return publicRound(room);
  }

  @Get("users/:id/rounds")
  async history(@Param("id", ParseUUIDPipe) id: string) {
    const rounds = await this.prisma.duel.findMany({ where: {
      outcome: { not: null }, guestId: { not: null }, OR: [{ hostId: id }, { guestId: id }],
    }, include, orderBy: [{ createdAt: "desc" }, { id: "desc" }] });
    return rounds.map(publicRound);
  }

  @Get("rounds/:id")
  async round(@Param("id", ParseUUIDPipe) id: string) {
    const room = await this.prisma.duel.findFirst({ where: { id, outcome: { not: null } }, include });
    if (!room) throw new NotFoundException();
    return publicRound(room);
  }
}
