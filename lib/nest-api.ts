import "server-only";
import { cookies } from "next/headers";
import { ACCESS_TOKEN_COOKIE } from "@/lib/auth-cookies";

export function nestFetch(path: `/${string}`, init?: RequestInit) {
  const apiUrl = process.env.NEST_API_URL ||
    (process.env.NODE_ENV === "development" ? "http://127.0.0.1:3001" : undefined);
  if (!apiUrl) {
    throw new Error("NEST_API_URL is missing");
  }

  return fetch(`${apiUrl.replace(/\/$/, "")}${path}`, {
    ...init,
    cache: "no-store",
  });
}

export async function authenticatedNestFetch(
  path: `/${string}`,
  init?: RequestInit,
) {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return undefined;
  }

  const headers = new Headers(init?.headers);
  headers.set("Authorization", `Bearer ${accessToken}`);
  return nestFetch(path, { ...init, headers });
}
