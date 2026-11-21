import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { Prisma } from "../generated/prisma/client.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { LoginDto, RegisterDto } from "./auth.dto.js";
import bcrypt from "bcrypt";
import { JwtService } from "@nestjs/jwt";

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
        data: {
          name,
          email,
          passwordHash,
          wallet: { create: { balanceCents: 0 } },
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

    const accessToken = await this.jwtService.signAsync({ sub: user.id });
    return { accessToken };
  }
}
