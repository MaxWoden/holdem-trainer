import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module.js";
import { DuelsController } from "./duels.controller.js";
import { DuelsService } from "./duels.service.js";

@Module({ imports: [PrismaModule], controllers: [DuelsController], providers: [DuelsService] })
export class DuelsModule {}
