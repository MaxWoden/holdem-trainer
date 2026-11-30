"use server";
import { authenticatedNestFetch } from "@/lib/nest-api";
import { revalidatePath } from "next/cache";
import { z } from "zod";

export async function adjustBalance(player: string, change: {id:string; expected:number; delta:number; reason:string}) {
  if (!z.uuid().safeParse(player).success) return "Некорректный пользователь";
  const response = await authenticatedNestFetch(`/admin/users/${player}/adjustments`, {
    method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(change),
  });
  if (!response?.ok) {
    if (response?.status === 409) revalidatePath("/admin/" + player);
    return response?.status === 409 ? "Баланс изменился. Проверь сумму ещё раз." : "Корректировка отклонена";
  }
  revalidatePath("/admin/" + player);
  return "";
}
