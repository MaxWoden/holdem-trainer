import "server-only";
import { cookies } from "next/headers";
import { REFRESH_TOKEN_COOKIE } from "@/lib/auth-cookies";
import { z } from "zod";
import { authenticatedNestFetch } from "@/lib/nest-api";

const currentUserSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string().nullable(),
  role: z.enum(["PLAYER", "MANAGER", "ADMIN"]),
});

export async function hasRefreshSession() {
  return (await cookies()).has(REFRESH_TOKEN_COOKIE);
}

export async function getCurrentUser() {
  const response = await authenticatedNestFetch("/auth/me");
  if (!response || response.status === 401) {
    return undefined;
  }

  if (!response.ok) {
    throw new Error("Не удалось загрузить профиль");
  }

  return currentUserSchema.parse(await response.json());
}

export function roleHome(role: "PLAYER" | "MANAGER" | "ADMIN") {
  return role === "PLAYER" ? "/poker-analysis" : "/admin";
}
