import { nestFetch } from "@/lib/nest-api";

export async function GET(request: Request) {
  try {
    const upstream = await nestFetch("/wins", {
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(5000)]),
    });
    if (upstream.ok) {
      return Response.json(await upstream.json(), {
        headers: { "Cache-Control": "no-store" },
      });
    }
    await upstream.body?.cancel();
  } catch {
    // The browser will retry when the event stream reconnects.
  }
  return new Response(null, { status: 502 });
}
