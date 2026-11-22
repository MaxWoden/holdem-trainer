import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { AuthService } from "./auth.service.js";
import {
  CurrentUserDto,
  LoginDto,
  LoginResponseDto,
  RefreshDto,
  RegisterDto,
} from "./auth.dto.js";
import { ApiBearerAuth, ApiOkResponse } from "@nestjs/swagger";
import { ThrottlerGuard } from "@nestjs/throttler";
import { UserRole } from "../generated/prisma/enums.js";
import { JwtAuthGuard } from "./jwt-auth.guard.js";
import { Roles } from "./roles.decorator.js";
import { RolesGuard } from "./roles.guard.js";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("register")
  async register(@Body() body: RegisterDto) {
    return this.authService.register(body);
  }

  @UseGuards(ThrottlerGuard)
  @ApiOkResponse({ type: LoginResponseDto })
  @Post("login")
  @HttpCode(200)
  async login(@Body() body: LoginDto) {
    return this.authService.login(body);
  }

  @Post("logout")
  @HttpCode(204)
  async logout(@Body() body: RefreshDto) {
    return this.authService.logout(body.refreshToken);
  }

  @ApiOkResponse({ type: LoginResponseDto })
  @Post("refresh")
  @HttpCode(200)
  async refresh(@Body() body: RefreshDto) {
    return this.authService.refresh(body.refreshToken);
  }

  @Get("me")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ type: CurrentUserDto })
  getCurrentUser(@Req() request: { user: { userId: string } }) {
    return this.authService.getCurrentUser(request.user.userId);
  }

  @Get("manager-check")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  async managerCheck() {}

  @Get("admin-check")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  adminCheck() {
    return { ok: true };
  }
}
