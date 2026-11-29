import {
  ExecutionContext,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { Reflector } from "@nestjs/core";
import { UserRole } from "../generated/prisma/enums.js";
import { ROLES_KEY } from "./roles.decorator.js";
import { PrismaService } from "../prisma/prisma.service.js";

@Injectable()
export class RolesGuard {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  public async canActivate(context: ExecutionContext) {
    const allowedRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    const request = context.switchToHttp().getRequest<{
      user?: { userId: string };
    }>();

    const userId = request.user?.userId;

    const user = await this.prisma.user.findUnique({ where: { id: userId } });

    if (!user) {
      return false;
    }

    return allowedRoles?.includes(user.role) ?? false;
  }
}
