import { authenticatedNestFetch } from "@/lib/nest-api";

export async function GET(request: Request) {
  try {
    const upstream = await authenticatedNestFetch("/wins/stream", {
      headers: { Accept: "text/event-stream" },
      signal: request.signal,
    });
    if (!upstream || upstream.status === 401 || upstream.status === 403) return new Response(null, { status: upstream?.status ?? 401 });
    if (upstream.ok && upstream.body &&
      upstream.headers.get("content-type")?.startsWith("text/event-stream")) {
      return new Response(upstream.body, {
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          "X-Accel-Buffering": "no",
        },
      });
    }
    await upstream.body?.cancel();
  } catch {
    // A failed upstream ends this connection.
  }

  // EventSource reconnects when an open stream closes.
  return new Response("retry: 3000\n\n", {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-store" },
  });
}
