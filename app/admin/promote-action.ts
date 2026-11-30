"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authenticatedNestFetch } from "@/lib/nest-api";

export async function promotePlayer(id: string, _previous: string) {
  if (!z.uuid().safeParse(id).success) return "Некорректный пользователь";
  const response = await authenticatedNestFetch(`/admin/users/${id}/promote`, { method: "POST" });
  if (!response?.ok) return "Не удалось назначить менеджера. Обнови страницу и проверь роль.";
  revalidatePath("/admin");
  revalidatePath(`/admin/${id}`);
  return "";
}
