import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { UsersService } from "./users.service.js";
import { CreateUserDto, UpdateUserNameDto } from "./create.user.dto.js";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";

@UseGuards(JwtAuthGuard)
@Controller("users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get(":id")
  async findById(@Param("id", ParseUUIDPipe) id: string) {
    return this.usersService.findById(id);
  }

  @Post()
  async create(@Body() body: CreateUserDto) {
    return this.usersService.create(body.name);
  }

  @Patch(":id")
  async updateName(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: UpdateUserNameDto,
    @Req() req: { user: { userId: string } },
  ) {

    if (req.user.userId !== id) {
      throw new ForbiddenException("Нельзя");
    }

    return this.usersService.updateName(id, body.name);
  }

  @HttpCode(204)
  @Delete(":id")
  delete(
    @Param("id", ParseUUIDPipe) id: string,
    @Req() req: { user: { userId: string } },
  ) {

    if (req.user.userId !== id) {
      throw new ForbiddenException("Нельзя");
    }

    return this.usersService.delete(id);
  }
}
