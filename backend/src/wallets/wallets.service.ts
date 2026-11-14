import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";

@Injectable()
export class WalletsService {
  constructor(private readonly prisma: PrismaService) {}

  async findByUserId(id: string) {
    const wallet = await this.prisma.wallet.findUnique({where: {userId: id}});

    if(!wallet){
      throw new NotFoundException();
    }

    return wallet;
  }
}
