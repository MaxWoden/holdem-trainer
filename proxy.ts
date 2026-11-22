import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from "@/lib/auth-cookies";

// Наличие cookie проверяем до рендера. JWT проверяет Nest при запросе профиля.
export function proxy(request: NextRequest) {
  if (
    !request.cookies.has(ACCESS_TOKEN_COOKIE) &&
    !request.cookies.has(REFRESH_TOKEN_COOKIE)
  ) {
    // Рендера здесь нет, поэтому не redirect() из next/navigation,
    // а готовый HTTP-ответ 307 с полным адресом в заголовке Location.
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/profile/:path*"],
};
