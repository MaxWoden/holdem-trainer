'use server'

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


