import { NextResponse, type NextRequest } from "next/server";

// Proxy срабатывает ДО рендера страниц. Здесь только быстрая проверка:
// есть ли вообще кука сессии. Существует ли такой пользователь,
// проверяет уже сама страница (и каждый Server Action).
export function proxy(request: NextRequest) {
  if (!request.cookies.has("session")) {
    // Рендера здесь нет, поэтому не redirect() из next/navigation,
    // а готовый HTTP-ответ 307 с полным адресом в заголовке Location.
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/profile/:path*"],
};
