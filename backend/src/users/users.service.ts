import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "../generated/prisma/client.js";
import { PrismaService } from "../prisma/prisma.service.js";

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true },
    });

    if (!user) {
      throw new NotFoundException();
    }

    return user;
  }

  create(name: string) {
    return this.prisma.user.create({ data: { name } });
  }

  async updateName(id: string, name: string) {
    try {
      return await this.prisma.user.update({ where: { id }, data: { name } });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2025"
      ) {
        throw new NotFoundException();
      }
      throw error;
    }
  }

  async delete(id: string) {
    try {
      await this.prisma.user.delete({ where: { id } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2025") {
          throw new NotFoundException();
        }
        if (error.code === "P2003") {
          throw new ConflictException("У пользователя есть связанные записи");
        }
      }
      throw error;
    }
  }
}
