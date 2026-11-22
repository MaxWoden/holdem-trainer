import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module.js";
import { WinsController } from "./wins.controller.js";
import { WinsService } from "./wins.service.js";

@Module({
  imports: [PrismaModule],
  controllers: [WinsController],
  providers: [WinsService],
  exports: [WinsService],
})
export class WinsModule {}
