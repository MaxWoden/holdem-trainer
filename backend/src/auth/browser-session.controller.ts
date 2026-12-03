import { Body, Controller, ForbiddenException, Headers, HttpCode, Post, Res, UnauthorizedException, UseGuards } from "@nestjs/common";
import { ThrottlerGuard } from "@nestjs/throttler";
import type { Response } from "express";
import { LoginDto } from "./auth.dto.js";
import { AuthService } from "./auth.service.js";
import { readCookie } from "./read-cookie.js";

function requireBrowserClient(header?: string) {
  if (header !== "1") throw new ForbiddenException();
}

function cookieOptions() {
  return { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/" };
}

function issueCookies(response: Response, tokens: Awaited<ReturnType<AuthService["login"]>>) {
  response.cookie("access_token", tokens.accessToken, { ...cookieOptions(), maxAge: 15 * 60_000 });
  response.cookie("refresh_token", tokens.refreshToken, { ...cookieOptions(), expires: new Date(tokens.refreshExpiresAt) });
}

@Controller("session")
export class BrowserSessionController {
  constructor(private readonly auth: AuthService) {}

  @Post("login")
  @UseGuards(ThrottlerGuard)
  @HttpCode(204)
  async login(@Headers("x-fishka-client") client: string, @Body() body: LoginDto, @Res({passthrough: true}) response: Response) {
    requireBrowserClient(client);
    issueCookies(response, await this.auth.login(body));
  }

  @Post("refresh")
  @HttpCode(204)
  async refresh(@Headers("x-fishka-client") client: string, @Headers("cookie") cookies: string, @Res({passthrough: true}) response: Response) {
    requireBrowserClient(client);
    const token = readCookie(cookies, "refresh_token");
    if (!token) throw new UnauthorizedException();
    issueCookies(response, await this.auth.refresh(token));
  }

  @Post("logout")
  @HttpCode(204)
  async logout(@Headers("x-fishka-client") client: string, @Headers("cookie") cookies: string, @Res({passthrough: true}) response: Response) {
    requireBrowserClient(client);
    const token = readCookie(cookies, "refresh_token");
    if (token) await this.auth.logout(token);
    response.clearCookie("access_token", cookieOptions());
    response.clearCookie("refresh_token", cookieOptions());
  }
}
