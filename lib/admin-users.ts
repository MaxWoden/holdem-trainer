import "server-only";
import { notFound, redirect } from "next/navigation";
import { authenticatedNestFetch } from "./nest-api";

export const roles = { PLAYER: "Игрок", MANAGER: "Менеджер", ADMIN: "Администратор" };
export type StaffUserView = {
  id: string; name: string; email: string | null; role: keyof typeof roles;
  wallet: { balanceCents: number } | null;
};

export async function adminUsersRequest(path: `/admin/${string}`) {
  const response = await authenticatedNestFetch(path);
  if (!response || response.status === 401) redirect("/login");
  if (response.status === 403) redirect("/poker-analysis");
  if (response.status === 404 || response.status === 400) notFound();
  if (!response.ok) throw new Error("Не удалось загрузить пользователей");
  return response.json();
}
