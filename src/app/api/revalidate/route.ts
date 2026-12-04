import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";

function isAuthorized(req: NextRequest): boolean {
  const secret = process.env.REVALIDATE_SECRET?.trim();
  if (!secret) return true;

  const querySecret = req.nextUrl.searchParams.get("secret");
  const headerSecret = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  return querySecret === secret || headerSecret === secret;
}

async function handleRevalidate(req: NextRequest) {
  if (!isAuthorized(req)) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  revalidateTag("catalog", { expire: 0 });
  return Response.json({
    ok: true,
    revalidated: "catalog",
    at: new Date().toISOString(),
  });
}

export async function GET(req: NextRequest) {
  return handleRevalidate(req);
}

export async function POST(req: NextRequest) {
  return handleRevalidate(req);
}
