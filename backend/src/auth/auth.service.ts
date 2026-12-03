import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { Prisma } from "../generated/prisma/client.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { type CurrentUserDto, LoginDto, RegisterDto } from "./auth.dto.js";
import bcrypt from "bcrypt";
import { JwtService } from "@nestjs/jwt";
import { randomBytes, createHash } from "crypto";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(body: RegisterDto) {
    const { name, email, password } = body;
    const passwordHash = await bcrypt.hash(password, 12);

    try {
      return await this.prisma.user.create({
        select: { id: true, name: true, email: true, role: true },
        data: {
          name,
          email,
          passwordHash,
          wallet: { create: { balanceCents: 1_000 } },
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2025") {
          throw new NotFoundException();
        }
        if (error.code === "P2002") {
          throw new ConflictException("Почта уже используется");
        }
      }
      throw error;
    }
  }

  async getCurrentUser(userId: string): Promise<CurrentUserDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, role: true },
    });

    if (!user) {
      throw new UnauthorizedException();
    }

    return user;
  }

  async login(body: LoginDto) {
    const { email, password } = body;
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, passwordHash: true },
    });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException("Неверная почта или пароль");
    }

    const isValid = await bcrypt.compare(password, user?.passwordHash);

    if (!isValid) {
      throw new UnauthorizedException("Неверная почта или пароль");
    }

    const refreshToken = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(refreshToken).digest("hex");

    const sevenDaysInMs = 7 * 24 * 60 * 60 * 1000;
    const expiresAt = new Date(Date.now() + sevenDaysInMs);

    await this.prisma.refreshSession.create({
      data: { userId: user.id, tokenHash, expiresAt },
    });

    const accessToken = await this.jwtService.signAsync({ sub: user.id });
    return { accessToken, refreshToken, refreshExpiresAt: expiresAt.toISOString() };
  }

  async refresh(refreshToken: string) {
    const oldTokenHash = createHash("sha256")
      .update(refreshToken)
      .digest("hex");
    const newRefreshToken = randomBytes(32).toString("hex");
    const newTokenHash = createHash("sha256")
      .update(newRefreshToken)
      .digest("hex");

    const [session] = await this.prisma.refreshSession.updateManyAndReturn({
      where: {
        tokenHash: oldTokenHash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      data: { tokenHash: newTokenHash },
      select: { userId: true, expiresAt: true },
    });

    if (!session) {
      throw new UnauthorizedException();
    }

    const accessToken = await this.jwtService.signAsync({
      sub: session.userId,
    });
    return {
      accessToken,
      refreshToken: newRefreshToken,
      refreshExpiresAt: session.expiresAt.toISOString(),
    };
  }

  async logout(refreshToken: string) {
    const oldTokenHash = createHash("sha256")
      .update(refreshToken)
      .digest("hex");

    await this.prisma.refreshSession.updateMany({
      where: { tokenHash: oldTokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
