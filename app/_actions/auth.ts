"use server";

import { z } from "zod";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { findUserByEmail } from "@/lib/users";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";

export type LoginResult = {
  ok: boolean;
  message: string;
};

const loginSchema = z.object({
  email: z.email({ error: "Введи корректный email" }),
  password: z.string().min(1, "Введи пароль"),
});

export async function login(
  prevState: LoginResult,
  formData: FormData,
): Promise<LoginResult> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0].message };
  }

  const { email, password } = parsed.data;
  const user = await findUserByEmail(email);

  // Одно сообщение на оба случая: не подсказываем, существует ли такой email.
  if (!user || user.password !== password) {
    return { ok: false, message: "Неверный email или пароль" };
  }

  // ВНИМАНИЕ: в куке открытый id — только для моков. Любой может поменять его
  // в DevTools. В реальном проекте здесь подписанный токен или id сессии из базы.
  (await cookies()).set(SESSION_COOKIE, user.id, sessionCookieOptions);
  redirect("/profile");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/");
}
