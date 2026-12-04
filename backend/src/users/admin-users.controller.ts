import { Body, Post, Req, ConflictException, Controller, ForbiddenException, Get, Header, NotFoundException, Param, ParseUUIDPipe, Query, UseGuards, BadRequestException } from "@nestjs/common";
import { z } from "zod";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import { RolesGuard } from "../auth/roles.guard.js";
import { Roles } from "../auth/roles.decorator.js";
import { PrismaService } from "../prisma/prisma.service.js";
import type { UserRole } from "../generated/prisma/enums.js";
import type { Prisma } from "../generated/prisma/client.js";

const fields = { id: true, name: true, email: true, role: true, wallet: { select: { balanceCents: true } } } as const;
const filters = z.object({
  q: z.string().trim().max(254).default(""),
  role: z.enum(["PLAYER", "MANAGER", "ADMIN"]).optional(),
  page: z.string().regex(/^[1-9]\d*$/).default("1").transform(Number).pipe(z.int().positive()),
});

@Controller("admin/users")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("MANAGER", "ADMIN")
export class AdminUsersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @Header("Cache-Control", "private, no-store")
  list(@Query() query: unknown) {
    const parsed = filters.safeParse(query);
    if (!parsed.success) throw new BadRequestException("Проверь параметры поиска");
    const { q, role, page: requested } = parsed.data;
    const contains = q.replace(/[\\%_]/g, "\\$&");
    const where: Prisma.UserWhereInput = { role, ...(q && { OR: [
      { name: { contains, mode: "insensitive" } }, { email: { contains, mode: "insensitive" } },
    ] }) };
    return this.prisma.$transaction(async tx => {
      const total = await tx.user.count({ where });
      const pages = Math.max(1, Math.ceil(total / 10));
      const page = Math.min(requested, pages);
      const users = await tx.user.findMany({ where, select: fields,
        orderBy: [{ name: "asc" }, { id: "asc" }], skip: (page - 1) * 10, take: 10 });
      return { users, total, page, pages };
    }, { isolationLevel: "RepeatableRead" });
  }

  @Post(":id/promote")
  @Roles("ADMIN")
  async promote(@Param("id", ParseUUIDPipe) id: string) {
    const result = await this.prisma.user.updateMany({
      where: { id, role: "PLAYER" }, data: { role: "MANAGER" },
    });
    if (!result.count) throw new ConflictException("Назначить можно только игрока");
    return { role: "MANAGER" };
  }

  @Post(":id/demote")
  @Roles("ADMIN")
  async demote(@Param("id", ParseUUIDPipe) id: string) {
    const result = await this.prisma.user.updateMany({
      where: { id, role: "MANAGER" }, data: { role: "PLAYER" },
    });
    if (!result.count) throw new ConflictException("Снять роль можно только с менеджера");
    return { role: "PLAYER" };
  }

  @Get(":id/adjustments")
  journal(@Param("id", ParseUUIDPipe) playerId: string) {
    return this.prisma.balanceAdjustment.findMany({
      where: { playerId }, orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      include: { actor: { select: { name: true } } },
    });
  }

  @Post(":id/adjustments")
  adjust(@Param("id", ParseUUIDPipe) playerId: string, @Body() body: unknown,
    @Req() req: { user: { userId: string } }) {
    const input = z.object({
      id: z.uuid(), delta: z.int().min(-2147483647).max(2147483647).refine(n => n !== 0),
      reason: z.string().trim().min(1).max(300), expected: z.int().nonnegative(),
    }).safeParse(body);
    if (!input.success) throw new BadRequestException("Проверь сумму и причину");
    const { id, delta, reason, expected } = input.data;
    const actorId = req.user.userId;
    return this.prisma.$transaction(async tx => {
      const users = await tx.$queryRaw<{ id: string; role: UserRole }[]>`
        SELECT id, role FROM users
        WHERE id IN (${actorId}::uuid, ${playerId}::uuid)
        ORDER BY id FOR UPDATE
      `;
      const actor = users.find(user => user.id === actorId);
      const target = users.find(user => user.id === playerId);
      if (actor?.role !== "ADMIN" && actor?.role !== "MANAGER") throw new ForbiddenException();
      if (!target) throw new NotFoundException("Пользователь не найден");
      if (target.role === "ADMIN" || (target.role === "MANAGER" && actor.role !== "ADMIN")) {
        throw new ForbiddenException("Недостаточно прав для изменения этого баланса");
      }
      const prior = await tx.balanceAdjustment.findUnique({ where: { id } });
      if (prior) {
        if (prior.actorId !== actorId || prior.playerId !== playerId || prior.delta !== delta || prior.reason !== reason || prior.before !== expected)
          throw new ConflictException("Ключ операции уже использован");
        return prior;
      }
      const after = expected + delta;
      if (after < 0 || after > 2147483647) throw new BadRequestException("Недопустимый итоговый баланс");
      await tx.wallet.upsert({ where: { userId: playerId }, create: { userId: playerId }, update: {} });
      const changed = await tx.wallet.updateMany({ where: { userId: playerId, balanceCents: expected }, data: { balanceCents: after } });
      if (!changed.count) throw new ConflictException("Баланс изменился. Обнови страницу");
      return tx.balanceAdjustment.create({ data: { id, actorId, playerId, delta, reason, before: expected, after } });
    });
  }

  @Get(":id")
  @Header("Cache-Control", "private, no-store")
  async detail(@Param("id", ParseUUIDPipe) id: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: fields });
    if (!user) throw new NotFoundException();
    return user;
  }
}
