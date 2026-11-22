import "server-only";
import { z } from "zod";
import { restoreSession } from "@/app/_actions/auth";
import { authenticatedNestFetch } from "@/lib/nest-api";
import {
  playResponseSchema,
  type PlayRequest,
  type PlayResponse,
} from "@/backend/src/games/rules/game-round";

type PlayResult =
  | { ok: true; round: PlayResponse }
  | { ok: false; message: string; retryable?: boolean };

const retryMessage = "Не удалось получить результат. Попробуй повторить эту же ставку.";
const errorSchema = z.object({ messages: z.array(z.string()).optional() });

export async function playRound(input: PlayRequest, key: unknown): Promise<PlayResult> {
  const idempotencyKey = z.uuid().safeParse(key);
  if (!idempotencyKey.success) {
    return { ok: false, message: "Не удалось подготовить ставку. Попробуй ещё раз." };
  }

  const send = () => authenticatedNestFetch("/bets/play", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey.data,
    },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(8000),
  });

  try {
    let response = await send();
    if (!response || response.status === 401) {
      const session = await restoreSession();
      if (!session.ok) return { ...session, ok: false, retryable: true };
      response = await send();
    }

    if (!response || response.status === 401) {
      return { ok: false, message: "Войди, чтобы делать ставки", retryable: true };
    }

    const payload: unknown = await response.json().catch(() => undefined);
    if (!response.ok) {
      if (response.status >= 500) return { ok: false, message: retryMessage, retryable: true };
      const error = errorSchema.safeParse(payload);
      return {
        ok: false,
        message: error.data?.messages?.join(". ") || "Не удалось сделать ставку",
      };
    }

    const round = playResponseSchema.safeParse(payload);
    return round.success
      ? { ok: true, round: round.data }
      : { ok: false, message: retryMessage, retryable: true };
  } catch {
    return { ok: false, message: retryMessage, retryable: true };
  }
}
