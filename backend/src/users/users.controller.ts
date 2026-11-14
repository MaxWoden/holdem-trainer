import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from "@nestjs/common";
import { UsersService } from "./users.service.js";
import { CreateUserDto, UpdateUserNameDto } from "./create.user.dto.js";

@Controller("users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get(":id")
  findById(@Param("id", ParseUUIDPipe) id: string) {
    return this.usersService.findById(id);
  }

  @Post()
  create(@Body() body: CreateUserDto) {
    return this.usersService.create(body.name);
  }

  @Patch(':id')
  updateName(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: UpdateUserNameDto,
  ){
    return this.usersService.updateName(id, body.name)
  }

  @HttpCode(204)
  @Delete(':id')
  delete(
    @Param("id", ParseUUIDPipe) id: string,
  ){
    return this.usersService.delete(id)
  }
}
