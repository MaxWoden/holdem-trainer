import { authenticatedNestFetch } from "@/lib/nest-api";
import { z } from "zod";

type Context = { params: Promise<{ path?: string[] }> };

async function forward(request: Request, { params }: Context) {
  const { path = [] } = await params;
  const [id, action] = path;
  const post = request.method === "POST";
  if (post && request.headers.get("origin") !== new URL(request.url).origin) return new Response(null, {status: 403});
  const valid = !path.length ? true : z.uuid().safeParse(id).success && (
    post ? path.length === 2 && (["ready","top-up","save"].includes(action ?? "") || action === "leave" || action === "join" || action === "decision")
         : path.length === 1 || (path.length === 2 && action === "stream"));
  if (!valid) return new Response(null, {status: 404});
  const response = await authenticatedNestFetch(action === "save" ? `/poker/duels/${id}/review` : path.length ? `/duels/${path.join("/")}` : "/duels", {
    ...(!path.length && post && request.headers.has("idempotency-key") && {headers: {"Idempotency-Key": request.headers.get("idempotency-key")!}}),
    method: request.method, signal: request.signal,
    ...(action === "decision" && {headers: {"Content-Type":"application/json"}, body: await request.text()}),
  });
  if (!response) return new Response(null, {status: 401});
  return new Response(response.body, {status: response.status, headers: {
    "Content-Type": response.headers.get("Content-Type") ?? "application/json",
    "Cache-Control":"no-store, no-transform", "X-Accel-Buffering":"no",
  }});
}

export { forward as GET, forward as POST };
