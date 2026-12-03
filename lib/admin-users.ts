export const roles = { PLAYER: "Игрок", MANAGER: "Менеджер", ADMIN: "Администратор" };
export type StaffUserView = {
  id: string; name: string; email: string | null; role: keyof typeof roles;
  wallet: { balanceCents: number } | null;
};
