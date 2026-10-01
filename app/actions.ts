'use server'

import { getGameBySlug } from '@/lib/games'
import { revalidatePath, revalidateTag, updateTag } from 'next/cache'

// Сразу: следующий запрос ждёт свежие данные (read-your-own-writes).
// Только Server Actions.
export async function refreshGamesNow() {
  updateTag('games')
}

// Мягко: отдаём старое, обновляем в фоне (stale-while-revalidate).
// Работает и в Route Handlers, поэтому подходит для вебхуков.
export async function refreshGamesSoft() {
  revalidateTag('games', 'max')
}

export async function refreshGamesPath() {
  revalidatePath('/games')
}

export async function placeBet(formData: FormData) {
  const amount = formData.get('amount');

      console.log("amount", amount)

  const bet = Number(amount);
  const {minBet, maxBet} = await getGameBySlug('coin-flip') ?? {};

  console.log('minBet', minBet);

    console.log('maxBet', maxBet);
  if(!minBet || bet < minBet || !maxBet || bet > maxBet){
    console.log("Неверная ставка");
    return;
  }
  console.log('все четко', bet);
}
