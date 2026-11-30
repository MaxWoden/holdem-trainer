"use server";

import { inviteId } from "@/lib/duel-invite";
import { z } from "zod";
import { refresh, revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser, roleHome } from "@/lib/auth";
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  accessCookieOptions,
  refreshCookieOptions,
} from "@/lib/auth-cookies";
import { nestFetch } from "@/lib/nest-api";

export type AuthFormResult = {
  ok: boolean;
  message: string;
};

const loginSchema = z.object({
  email: z.email({ error: "Введи корректный email" }),
  password: z.string().min(1, "Введи пароль"),
});

const registerSchema = loginSchema.extend({
  name: z.string().trim().min(1, "Введи имя"),
  password: z.string().min(8, "Используй не меньше 8 символов"),
});

const tokenPairSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  refreshExpiresAt: z.iso.datetime(),
});

function postAuth(path: `/auth/${string}`, body: unknown) {
  return nestFetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function saveTokenCookies(response: Response) {
  const payload: unknown = await response.json().catch(() => undefined);
  const tokens = tokenPairSchema.safeParse(payload);
  if (!tokens.success) {
    return false;
  }

  const { accessToken, refreshToken, refreshExpiresAt } = tokens.data;
  const cookieStore = await cookies();
  cookieStore.set(ACCESS_TOKEN_COOKIE, accessToken, accessCookieOptions);
  cookieStore.set(REFRESH_TOKEN_COOKIE, refreshToken, {
    ...refreshCookieOptions,
    expires: new Date(refreshExpiresAt),
  });
  return true;
}

export async function login(
  _previousState: AuthFormResult,
  formData: FormData,
): Promise<AuthFormResult> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0].message };
  }

  let response: Response;
  try {
    response = await postAuth("/auth/login", parsed.data);
  } catch {
    return { ok: false, message: "Не удалось подключиться к API" };
  }

  if (response.status === 401) {
    return { ok: false, message: "Неверный email или пароль" };
  }

  if (response.status === 429) {
    return { ok: false, message: "Слишком много попыток, попробуй чуть позже" };
  }

  if (response.status === 400) {
    return { ok: false, message: "Проверь email и пароль" };
  }

  if (!response.ok || !(await saveTokenCookies(response))) {
    return { ok: false, message: "Не удалось выполнить вход" };
  }

  const invite = inviteId(formData.get("invite"));
  revalidatePath("/", "layout");
  if (invite) redirect(`/duels/${invite}?invited=1`);
  const user = await getCurrentUser();
  if (!user) return { ok:false, message:"Не удалось подтвердить вход. Попробуй ещё раз." };
  redirect(roleHome(user.role));
}

export async function register(
  _previousState: AuthFormResult,
  formData: FormData,
): Promise<AuthFormResult> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0].message };
  }

  if (parsed.data.password !== formData.get("confirmPassword")) {
    return { ok: false, message: "Пароли не совпадают" };
  }

  let response: Response;
  try {
    response = await postAuth("/auth/register", parsed.data);
  } catch {
    return { ok: false, message: "Не удалось подключиться к API" };
  }

  if (response.status === 409) {
    return { ok: false, message: "Этот email уже используется" };
  }

  if (!response.ok) {
    return { ok: false, message: "Не удалось зарегистрироваться" };
  }

  const invite = inviteId(formData.get("invite"));
  redirect("/login?registered=1" + (invite ? `&invite=${invite}` : ""));
}

export async function restoreSession(): Promise<AuthFormResult> {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get(REFRESH_TOKEN_COOKIE)?.value;
  if (!refreshToken) {
    return { ok: false, message: "Сессия закончилась. Войди снова." };
  }

  try {
    if (cookieStore.has(ACCESS_TOKEN_COOKIE) && await getCurrentUser()) {
      refresh();
      return { ok: true, message: "" };
    }

    const response = await postAuth("/auth/refresh", { refreshToken });
    if (response.status === 401) {
      return { ok: false, message: "Сессия закончилась. Войди снова." };
    }
    if (response.ok && await saveTokenCookies(response)) {
      refresh();
      return { ok: true, message: "" };
    }
  } catch {
    return { ok: false, message: "Не удалось подключиться к API" };
  }

  return { ok: false, message: "Не удалось восстановить сессию" };
}

export async function logout(): Promise<AuthFormResult> {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get(REFRESH_TOKEN_COOKIE)?.value;

  if (refreshToken) {
    try {
      const response = await postAuth("/auth/logout", { refreshToken });
      if (!response.ok) {
        return { ok: false, message: "Не удалось выйти. Попробуй ещё раз." };
      }
    } catch {
      return { ok: false, message: "Не удалось подключиться к API" };
    }
  }

  cookieStore.delete(ACCESS_TOKEN_COOKIE);
  cookieStore.delete(REFRESH_TOKEN_COOKIE);
  redirect("/");
}
