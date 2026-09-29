export type User = {
  id: string;
  name: string;
  totalAmount: number;
};

const users: User[] = [
  {
    id: "1",
    name: "Max",
    totalAmount:100,
  },
  {
    id: "2",
    name: "Nick",
    totalAmount:80,
  },
  {
    id: "3",
    name: "Jack",
    totalAmount:70,
  },
];

// Асинхронные специально: сейчас просто отдают массив из памяти,
// но в Block 2 внутри появится fetch к NestJS — страницы,
// которые их вызывают, менять не придётся.

export async function getLeaderboard(): Promise<User[]> {
  // 'use cache'
  console.log("getLeaderboard вызван");
  await new Promise((r) => setTimeout(r, 2000));
  return users;
}
