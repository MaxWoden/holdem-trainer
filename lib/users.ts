// Мок-пользователи. Пароли открытым текстом — ТОЛЬКО потому, что это моки:
// в реальном проекте хранится хеш (bcrypt/argon2), это будет в блоке про бэкенд.
import "server-only";

export type User = {
  id: string;
  email: string;
  password: string;
  name: string;
};

// То, что можно показывать в интерфейсе: без пароля.
export type PublicUser = Omit<User, "password">;

const users: User[] = [
  { id: "1", email: "max@fishka.dev", password: "123456", name: "Макс" },
  { id: "2", email: "anna@fishka.dev", password: "qwerty", name: "Анна" },
  { id: "3", email: "dima@fishka.dev", password: "dima123", name: "Дмитрий" },
  { id: "4", email: "olga@fishka.dev", password: "olga123", name: "Ольга" },
  { id: "5", email: "igor@fishka.dev", password: "igor123", name: "Игорь" },
];

// Асинхронные специально: потом здесь будет запрос к NestJS.
export async function findUserByEmail(email: string): Promise<User | undefined> {
  return users.find((user) => user.email === email.toLowerCase());
}

export async function getUserById(id: string): Promise<PublicUser | undefined> {
  const user = users.find((u) => u.id === id);
  if (!user) return undefined;
  return { id: user.id, email: user.email, name: user.name };
}

export async function getAllUsers(): Promise<PublicUser[]> {
  return users.map(({ id, email, name }) => ({ id, email, name }));
}
