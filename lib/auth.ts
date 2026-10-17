import "server-only";
import { cookies } from "next/headers";
import { getUserById, type PublicUser } from "@/lib/users";

export const SESSION_COOKIE = "session";

export const sessionCookieOptions = {
  httpOnly: true,
  // На http://localhost часть браузеров не сохраняет secure-куки, поэтому только в проде.
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  maxAge: 60 * 60 * 24 * 7, // неделя, в секундах
};

// Единственное место, где по куке определяется текущий пользователь.
// Им пользуются страницы и КАЖДЫЙ Server Action: proxy проверяет только
// наличие куки, а настоящая проверка — здесь.
export async function getCurrentUser(): Promise<PublicUser | undefined> {
  const userId = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!userId) return undefined;
  return getUserById(userId);
}
