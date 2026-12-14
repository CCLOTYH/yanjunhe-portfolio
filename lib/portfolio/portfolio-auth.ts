import { timingSafeEqual } from "node:crypto";

function safeEqual(a: string, b: string): boolean {
  const bufferA = Buffer.from(a, "utf8");
  const bufferB = Buffer.from(b, "utf8");
  if (bufferA.length !== bufferB.length) {
    return false;
  }
  return timingSafeEqual(bufferA, bufferB);
}

export function adminTokenFrom(request: Request): string | null {
  const header = request.headers.get("x-admin-token");
  if (header) {
    return header.trim();
  }
  const authorization = request.headers.get("authorization");
  if (authorization && /^Bearer /i.test(authorization)) {
    return authorization.replace(/^Bearer /i, "").trim();
  }
  return null;
}

export function requireAdmin(
  request: Request,
  operation = "write operations",
): Response | null {
  const expected = process.env.ADMIN_API_TOKEN;
  if (!expected) {
    return Response.json(
      {
        ok: false,
        error: `Admin access for ${operation} is not configured on this server. Set ADMIN_API_TOKEN to enable it.`,
      },
      { status: 503 },
    );
  }

  const provided = adminTokenFrom(request);
  if (!provided || !safeEqual(provided, expected)) {
    return Response.json(
      { ok: false, error: `Unauthorized. A valid admin token is required for ${operation}.` },
      { status: 401 },
    );
  }
  return null;
}
