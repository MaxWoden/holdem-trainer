import { revalidateTag } from "next/cache";

export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  const token = request.headers.get("x-revalidate-secret");

  if (!secret || token !== secret) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const tag = new URL(request.url).searchParams.get("tag");

  if (!tag) {
    return Response.json({ error: "Missing tag" }, { status: 400 });
  }

  revalidateTag(tag, "max");
  return Response.json({ revalidated: true });
}
